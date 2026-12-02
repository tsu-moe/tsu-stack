import { apiDiscoveryPaths } from "@tsu-stack/api/discovery";
import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";

declare const __BUILD_ENABLE_OPEN_API_DOCS__: boolean;

export const apiLinks = __BUILD_ENABLE_OPEN_API_DOCS__
  ? {
      docs: resolvePublicAssetUrl(ENV_WEB_ISOMORPHIC.VITE_SERVER_URL, apiDiscoveryPaths.reference),
      spec: resolvePublicAssetUrl(ENV_WEB_ISOMORPHIC.VITE_SERVER_URL, apiDiscoveryPaths.specification)
    }
  : undefined;
export const repositoryUrl = "https://github.com/tsu-moe/tsu-stack";
export const scaffoldingUrl = `${repositoryUrl}/blob/main/tools/create-tsu-stack/README.md`;
