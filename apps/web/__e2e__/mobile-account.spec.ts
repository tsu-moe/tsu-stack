import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "no-preference" });

test("keeps the mobile account menu accessible while the navigation links scroll", async ({ page }) => {
  const user = { name: "Ada Lovelace", email: "ada@example.com", image: null };
  let signedIn = true;
  await page.route("**/_serverFn/**", (route) => route.fulfill({ json: { result: signedIn ? user : null } }));
  await page.route("**/auth/sign-out", (route) => {
    signedIn = false;
    return route.fulfill({ json: { success: true } });
  });

  await page.setViewportSize({ width: 390, height: 360 });
  await page.goto("./");

  const header = page.getByRole("banner");
  const desktopUserDropdown = header.getByRole("button", { name: "Open account menu" });
  const mobileMenu = header.getByRole("navigation", { name: "Navigation" });
  const mobileAccount = mobileMenu.getByRole("button", { name: `${user.name} ${user.email}` });
  const menuToggle = header.getByRole("button", { name: "Toggle menu" });

  await menuToggle.click();
  const links = mobileMenu.locator('[data-slot="mobile-site-nav-links"] [data-slot="scroll-area-viewport"]');
  await expect(links.locator('[data-slot="scroll-area-content"]')).toHaveCSS("animation-name", "none");
  await expect(mobileAccount).toBeInViewport({ ratio: 1 });
  await expect(desktopUserDropdown).toBeHidden();

  await mobileMenu
    .locator("summary")
    .filter({ hasText: /^Stack$/ })
    .click();
  await expect(links).toHaveAttribute("data-overflow-y-end", "");
  await expect(links).toHaveCSS("mask-image", /linear-gradient/);
  const accountBounds = await mobileAccount.boundingBox();
  const linkBounds = await links.boundingBox();
  expect(linkBounds!.y + linkBounds!.height).toBeLessThan(accountBounds!.y);
  const scrollTop = await links.evaluate((element) => element.scrollTop);
  await links.hover();
  await page.mouse.wheel(0, 600);
  await expect.poll(() => links.evaluate((element) => element.scrollTop)).toBeGreaterThan(scrollTop);
  await expect(links).toHaveAttribute("data-overflow-y-start", "");
  expect(await mobileAccount.boundingBox()).toEqual(accountBounds);

  await mobileAccount.click();
  const dropdown = page.getByRole("menu");
  await expect(dropdown).toHaveAttribute("data-align", "center");
  await expect(dropdown.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
  await expect(dropdown.getByRole("menuitem", { name: "Plan and billing" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dropdown).toBeHidden();
  await expect(mobileAccount).toBeFocused();

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(mobileMenu).toBeHidden();
  await expect(desktopUserDropdown).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(desktopUserDropdown).toBeHidden();
  await menuToggle.click();
  await mobileAccount.click();
  await dropdown.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(menuToggle).toBeFocused();
  await expect(mobileMenu).toBeHidden();

  await menuToggle.click();
  await expect(mobileMenu.getByRole("link", { name: "Get Started" })).toBeVisible();
});
