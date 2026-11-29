import { expect, test } from "@playwright/test";

test("loads the app entry page", async ({ page, baseURL }) => {
  if (!baseURL) throw new Error("Set the Playwright baseURL in the web app config.");
  const origin = new URL(baseURL).origin;
  await page.route(/^https?:\/\//, (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  );

  const response = await page.goto(process.env.PLAYWRIGHT_ENTRY_PATH ?? "./");
  expect(response?.ok()).toBe(true);
  expect(response?.headers()["content-type"]).toContain("text/html");
});
