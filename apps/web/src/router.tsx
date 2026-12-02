import { matchQuery } from "@tanstack/react-query";
import { type ErrorRouteComponent } from "@tanstack/react-router";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { authQueryKeys } from "@tsu-stack/auth/tanstack-start";
import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";
import { m } from "@tsu-stack/i18n/messages";
import { type Locale } from "@tsu-stack/i18n/runtime";
import { initLog, log } from "@tsu-stack/logger/client";
import { type SitemapRouteData } from "@tsu-stack/seo/discovery";
import { Spinner } from "@tsu-stack/ui/components/spinner";

import { QueryClientProvider, getQueryClient } from "@/shared/providers/query-client.provider";

import { DefaultNotFoundPage } from "@/pages/default-not-found";

import { appConfig } from "@/config/app.config";
import { routeTree } from "@/routeTree.gen";

const browserLogEndpoint = `${ENV_WEB_ISOMORPHIC.VITE_SERVER_URL.replace(/\/$/, "")}/_logs/ingest`;

export function getRouter() {
  const queryClient = getQueryClient();

  const router = createTanStackRouter({
    /**
     * Don't use defaultErrorComponent and prefer __root's errorComponent
     * in order to prevent nesting with existing layouts
     * @see {@link https://github.com/TanStack/router/issues/1181#issuecomment-2192468966}
     */
    defaultErrorComponent: (({ error }) => {
      throw error;
    }) satisfies ErrorRouteComponent,
    defaultOnCatch: (error, { componentStack }) => {
      const failedMatch = router.state.matches.find((match) => match.status === "error" && match.error === error);
      log.error({
        error,
        event: failedMatch ? "ui.route.failed" : "ui.render.failed",
        mechanism: failedMatch ? "router-boundary" : "react-boundary",
        route: failedMatch?.fullPath ?? router.state.matches.at(-1)?.fullPath,
        componentStack: componentStack ?? undefined
      });
    },
    defaultNotFoundComponent: DefaultNotFoundPage,
    defaultPendingComponent: () => (
      <Spinner className="fixed inset-0 m-auto flex items-center justify-center" label={m.ui__loading()} />
    ),
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultStructuralSharing: true,
    context: { queryClient },
    routeTree,
    scrollRestoration: true,
    Wrap: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  });

  initLog({
    batchedTransport: { drain: { endpoint: browserLogEndpoint } },
    console: false,
    environment: import.meta.env.PROD ? "production" : "development",
    version: appConfig.site.version,
    getRoute: () => router.state.matches.at(-1)?.fullPath
  });
  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    dehydrateOptions: {
      shouldDehydrateQuery: (query) =>
        query.state.data !== null || !matchQuery({ queryKey: authQueryKeys.user, exact: true }, query)
    },
    handleRedirects: true,
    wrapQueryClient: false
  });

  return router;
}

declare module "@tanstack/react-router" {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- TanStack Router merges this interface.
  interface Register {
    router: ReturnType<typeof getRouter>;
  }

  // oxlint-disable-next-line typescript/consistent-type-definitions -- TanStack Router merges this interface.
  interface StaticDataRouteOption {
    sitemap?: SitemapRouteData<Locale>;
  }
}
