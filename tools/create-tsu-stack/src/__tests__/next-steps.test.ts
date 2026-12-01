import { expect, it } from "vite-plus/test";

import { buildNextSteps } from "#@/next-steps";

it("uses the generated web workspace to log in to Wrangler", () => {
  const steps = buildNextSteps({ install: true, projectDirectory: ".", setup: "local", variant: "cloudflare-d1" });

  expect(steps.split("\n")).toContain("vp exec --filter ./apps/web -- wrangler login");
});
