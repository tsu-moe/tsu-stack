import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "no-preference" });

const user = { name: "Ada Lovelace", email: "ada@example.test", image: null };

for (const session of [user, null]) {
  test(`fades in the desktop navbar once when signed ${session ? "in" : "out"}`, async ({ page }) => {
    await page.route("**/_serverFn/**", (route) => route.fulfill({ json: { result: session } }));
    await page.addInitScript(() => {
      document.addEventListener("animationstart", (event) => {
        if (event.animationName === "blur-fade" && event.target instanceof Element && event.target.closest("header")) {
          performance.mark("navbar-fade");
        }
      });
    });

    const header = page.getByRole("banner");
    const accountAction = session
      ? header.getByRole("button", { name: "Open account menu" })
      : header.getByRole("link", { name: "Get Started" });
    const fadeCount = () => page.evaluate(() => performance.getEntriesByName("navbar-fade").length);

    await page.goto("./");
    await expect(accountAction).toBeVisible();
    await expect.poll(fadeCount).toBe(1);
    await expect(header.locator('[data-slot="blur-fade"]')).toHaveAttribute("data-blur-fade-state", "settled");

    await page.getByRole("link", { name: "Terms of Service" }).click();
    await expect(page).toHaveURL(/\/terms-of-service\/?$/);
    await expect(accountAction).toBeVisible();
    await expect(header.locator('[data-slot="blur-fade"]')).toHaveCSS("animation-name", "none");
    expect(await fadeCount()).toBe(1);
  });
}
