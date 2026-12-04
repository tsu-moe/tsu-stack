import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("waits for the session before showing the mobile account action", async ({ page }) => {
  let releaseSession!: () => void;
  const session = new Promise<void>((resolve) => {
    releaseSession = resolve;
  });
  const user = { name: "Ada Lovelace", email: "ada@example.test", image: null };
  await page.route("**/_serverFn/**", async (route) => {
    await session;
    await route.fulfill({ json: { result: user } });
  });

  const menu = page.getByRole("navigation", { name: "Navigation" });
  const sessionRequest = page.waitForRequest("**/_serverFn/**");
  try {
    await page.goto("./");
    await sessionRequest;
    const header = page.getByRole("banner");
    await expect(header.getByRole("button", { name: "Switch language" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Toggle theme" })).toBeVisible();
    await page.getByRole("button", { name: "Toggle menu" }).click();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "Get Started" })).toHaveCount(0);
  } finally {
    releaseSession();
  }

  await expect(menu.getByRole("button", { name: `${user.name} ${user.email}` })).toBeVisible();
});
