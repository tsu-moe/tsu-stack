import { matchQuery } from "@tanstack/react-query";
import { type ErrorRouteComponent } from "@tanstack/react-router";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { authQueryKeys } from "@tsu-stack/auth/tanstack-start";
import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";
import { m } from "@tsu-stack/i18n/messages";
import { initLog, log } from "@tsu-stack/logger/client";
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
    // IMPORTANT: Let TanStack Query handle data fetching & caching instead of TanStack Router, default options are found in createQueryClient()
    // https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#passing-all-loader-events-to-an-external-cache
    // This enables Route.loader logic to rerun on every navigation, so let queryClient.query() decide whether cached data is fresh enough to reuse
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
  // Required when setting up React Query with SSR, see: https://tanstack.com/router/v1/docs/integrations/query
  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    dehydrateOptions: {
      shouldDehydrateQuery: (query) =>
        query.state.data !== null || !matchQuery({ queryKey: authQueryKeys.user, exact: true }, query)
    },
    handleRedirects: true,
    // Since we have our own QueryClientProvider implementation, we need to disable the default one from the integration
    wrapQueryClient: false
  });

  return router;
}

declare module "@tanstack/react-router" {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- TanStack Router merges this interface.
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
