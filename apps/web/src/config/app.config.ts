import { apiDiscoveryPaths } from "@tsu-stack/api/discovery";
import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";
import { baseLocale, locales } from "@tsu-stack/i18n/runtime";
import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";
import { type ContentSignals } from "@tsu-stack/seo/discovery";
import { type JsonLdPublisher } from "@tsu-stack/seo/json-ld";

import { type FileRouteTypes } from "@/routeTree.gen";

type ProjectIdentity = {
  name: string;
  description?: string;
  repositoryUrl?: string;
  documentationUrl?: string;
  cliReferenceUrl?: string;
  supportUrl?: string;
  supportEmail?: string;
  publisher?: JsonLdPublisher;
  publishedLegalPages?: boolean;
  contentSignals?: ContentSignals;
};

export const projectIdentity: ProjectIdentity = {
  name: "tsu!stack",
  repositoryUrl: "https://github.com/tsu-moe/tsu-stack",
  documentationUrl: "https://github.com/tsu-moe/tsu-stack",
  cliReferenceUrl: "https://github.com/tsu-moe/tsu-stack/blob/main/tools/create-tsu-stack/README.md",
  publisher: { name: "tsu!moe", type: "Person", url: "https://github.com/tsu-moe" },
  publishedLegalPages: true,
  contentSignals: { "ai-train": "no", search: "yes", "ai-input": "yes" }
};

export const githubRepositoryUrl = projectIdentity.repositoryUrl
  ?.match(/^https:\/\/github\.com\/[^/?#]+\/[^/?#]+\/?$/i)?.[0]
  .replace(/\/$/, "");

export const publicMarkdownPaths = { home: "/" } as const satisfies Readonly<Record<string, NavigateTo>>;
export type PublicMarkdownPath = (typeof publicMarkdownPaths)[keyof typeof publicMarkdownPaths];

export const siteDiscoveryPaths = {
  agentIndex: "/llms.txt",
  robots: "/robots.txt",
  sitemap: "/sitemap.xml"
} as const satisfies Readonly<Record<string, FileRouteTypes["fullPaths"]>>;

const siteUrl = new URL(ENV_WEB_ISOMORPHIC.VITE_WEB_URL);

declare const __BUILD_SOURCE_COMMIT__: string;
declare const __BUILD_ENABLE_OPEN_API_DOCS__: boolean;

export const apiLinks =
  typeof __BUILD_ENABLE_OPEN_API_DOCS__ !== "undefined" && __BUILD_ENABLE_OPEN_API_DOCS__
    ? {
        docs: resolvePublicAssetUrl(ENV_WEB_ISOMORPHIC.VITE_SERVER_URL, apiDiscoveryPaths.reference),
        spec: resolvePublicAssetUrl(ENV_WEB_ISOMORPHIC.VITE_SERVER_URL, apiDiscoveryPaths.specification)
      }
    : undefined;

export const appConfig = Object.freeze({
  i18n: {
    baseLocale,
    cookieName: "LOCALE",
    locales
  },
  site: {
    basePath: siteUrl.pathname,
    baseUrl: siteUrl.origin,
    shortName: projectIdentity.name,
    url: ENV_WEB_ISOMORPHIC.VITE_WEB_URL,
    version: typeof __BUILD_SOURCE_COMMIT__ === "undefined" ? "unknown" : __BUILD_SOURCE_COMMIT__
  }
});
