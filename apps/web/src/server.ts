import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";
import { ENV_WEB_SERVER } from "@tsu-stack/env/web/server";
import { paraglideMiddleware } from "@tsu-stack/i18n/server";
import { LOG_SERVICES, REQUEST_LOG_SAMPLING, initLogger } from "@tsu-stack/logger/server";
import { getTanstackStartRequestLogger } from "@tsu-stack/logger/server/tanstack-start";
import { createPageRepresentationHandler } from "@tsu-stack/seo/discovery";
import { createMarkdownPageRenderer } from "@tsu-stack/seo/discovery/markdown";

import { getNotFoundMarkdownBlocks } from "@/pages/default-not-found";
import { getHomeMarkdownBlocks } from "@/pages/home";

import { appConfig } from "@/config/app.config";
import { publicMarkdownPaths, type PublicMarkdownPath } from "@/config/public-markdown.config";

const servePublicPage = createPageRepresentationHandler({
  basePath: appConfig.site.basePath,
  baseLocale: appConfig.i18n.baseLocale,
  locales: appConfig.i18n.locales,
  pages: {
    [publicMarkdownPaths.home]: createMarkdownPageRenderer(getHomeMarkdownBlocks)
  } satisfies Record<PublicMarkdownPath, unknown>,
  renderNotFound: createMarkdownPageRenderer(getNotFoundMarkdownBlocks)
});

initLogger({
  env: {
    environment: ENV_WEB_SERVER.NODE_ENV,
    service: LOG_SERVICES.WEB_SERVER,
    version: ENV_WEB_SERVER.SOURCE_COMMIT
  },
  sampling: REQUEST_LOG_SAMPLING
});

const handleRequest = createStartHandler((context) => {
  const { matches } = context.router.state;
  const failure = matches.find((match) => match.status === "error");
  const logger = getTanstackStartRequestLogger();
  logger.set({ route: failure?.fullPath ?? matches.at(-1)?.fullPath });
  if (failure) logger.error(failure.error);
  return defaultStreamHandler(context);
});

export default {
  async fetch(req: Request, env?: { ASSETS?: { fetch(request: Request): Promise<Response> } }): Promise<Response> {
    const response = await servePublicPage(
      req,
      (request) => paraglideMiddleware(request, () => handleRequest(request)),
      env?.ASSETS
    );
    const headers = new Headers(response.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    if (ENV_WEB_ISOMORPHIC.VITE_WEB_URL.startsWith("https:")) {
      headers.set("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
    }
    if (headers.get("Content-Type")?.includes("text/html")) {
      headers.set("Cache-Control", "private, no-store");
    }

    return new Response(response.body, {
      headers,
      status: response.status,
      statusText: response.statusText
    });
  }
};
