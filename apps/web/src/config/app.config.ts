import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";
import { baseLocale, locales } from "@tsu-stack/i18n/runtime";

import { siteDiscovery } from "@/config/site-discovery.config";

const siteUrl = new URL(ENV_WEB_ISOMORPHIC.VITE_WEB_URL);
const emailSupport = `support@${siteUrl.host}`;

declare const __BUILD_SOURCE_COMMIT__: string;

export const appConfig = Object.freeze({
  i18n: {
    baseLocale,
    cookieName: "LOCALE",
    locales
  },
  site: {
    author: "tsu!moe",
    basePath: siteUrl.pathname,
    baseUrl: siteUrl.origin,
    discovery: siteDiscovery,
    emailSupport,
    jurisdictionCountry: { en: "the Republic of the Philippines", de: "Republik der Philippinen" },
    longName: "Batteries-Included TanStack Start Monorepo Boilerplate Template | tsu!stack",
    serverLocation: "Japan",
    shortName: "tsu!stack",
    url: ENV_WEB_ISOMORPHIC.VITE_WEB_URL,
    version: __BUILD_SOURCE_COMMIT__
  }
});
