import { readdir } from "node:fs/promises";

import { expect, test } from "@playwright/test";

test("serves API liveness under the configured server base path", async ({ request }) => {
  const server = process.env.VITE_SERVER_URL!.replace(/\/$/, "");
  const response = await request.get(`${server}/health/live`, { maxRedirects: 0 });
  await expect(response).toBeOK();
  expect(await response.json()).toMatchObject({ status: "healthy" });
});

test("includes migration files in the merged Node build", async () => {
  test.skip(process.env.PLAYWRIGHT_PRODUCTION_VARIANT !== "merged", "Only the merged Node build ships migrations.");
  const migrations = new URL("../.output/server/migrations/", import.meta.url);
  const files = await readdir(migrations, { recursive: true, withFileTypes: true });
  expect(files.filter((file) => file.isFile()).map((file) => file.name)).toContain("migration.sql");
});
