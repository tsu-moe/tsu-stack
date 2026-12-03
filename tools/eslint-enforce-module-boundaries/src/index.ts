import { definePlugin } from "vite-plus/lint/plugins";

import { packageApiRule } from "./package-api.ts";
import { placementRule } from "./placement.ts";

export default definePlugin({
  meta: { name: "module-boundaries" },
  rules: { "package-public-api": packageApiRule, "closer-web-owner": placementRule }
});
