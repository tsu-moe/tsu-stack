import { expect, test } from "@playwright/test";

test("loads the app entry page", async ({ request, baseURL }) => {
  if (!baseURL) throw new Error("Set the Playwright baseURL in the web app config.");

  const response = await request.get(process.env.PLAYWRIGHT_ENTRY_PATH ?? "./");
  await expect(response).toBeOK();
  expect(new URL(response.url()).origin).toBe(new URL(baseURL).origin);
  expect(response.headers()["content-type"]).toContain("text/html");
});
