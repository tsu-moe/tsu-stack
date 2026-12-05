import { expect, it } from "vite-plus/test";

import { buildNextSteps } from "#@/next-steps";

it("uses the generated web workspace to log in to Wrangler", () => {
  const steps = buildNextSteps({ install: true, projectDirectory: ".", setup: "local", variant: "cloudflare-d1" });

  expect(steps.split("\n")).toContain("vp exec --filter ./apps/web -- wrangler login");
});

it("directs manual Varlock setup to the environment guide before migrations", () => {
  const steps = buildNextSteps(
    { install: true, projectDirectory: ".", setup: "none", variant: "separate" },
    "win32",
    true
  );

  expect(steps.split("\n")).toEqual([
    "# Set up .env.local as described in .github/README.md#environment-variables.",
    "vp run db:dev:start",
    "vp run db:migrate",
    "vp run dev"
  ]);
});
