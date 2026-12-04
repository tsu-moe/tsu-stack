import { expect, test } from "@playwright/test";

const user = { name: "Ada Lovelace", email: "ada@example.test", image: null };
const locales = [
  {
    path: "./",
    width: 1280,
    language: "Switch language",
    theme: "Toggle theme",
    guest: "Get Started",
    account: "Open account menu"
  },
  {
    path: "de/",
    width: 1024,
    language: "Sprache wechseln",
    theme: "Farbschema wechseln",
    guest: "Loslegen",
    account: "Kontomenü öffnen"
  }
];

for (const { path, width, language, theme, guest, account } of locales) {
  for (const signedIn of [false, true]) {
    test(`keeps the ${guest} navbar stable when the ${signedIn ? "signed-in" : "guest"} session resolves`, async ({
      page
    }) => {
      await page.setViewportSize({ width, height: 900 });
      let releaseSession!: () => void;
      const session = new Promise<void>((resolve) => {
        releaseSession = resolve;
      });
      await page.route("**/_serverFn/**", async (route) => {
        await session;
        await route.fulfill({ json: { result: signedIn ? user : null } });
      });

      const header = page.getByRole("banner");
      const stackMenu = header.getByRole("button", { name: "Stack", exact: true });
      const languageSwitcher = header.getByRole("button", { name: language });
      const themeSwitcher = header.getByRole("button", { name: theme });
      const getStarted = header.getByRole("link", { name: guest });
      const accountMenu = header.getByRole("button", { name: account });
      const sessionRequest = page.waitForRequest("**/_serverFn/**");
      const initialBounds = await test.step("Measure the public header while the session is pending", async () => {
        try {
          await page.goto(path);
          await sessionRequest;
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          await expect(getStarted).toHaveCount(0);
          await expect(accountMenu).toHaveCount(0);
          await page.evaluate(() => document.fonts.ready);
          await expect(languageSwitcher).toBeHidden();
          await expect(themeSwitcher).toBeHidden();
          await expect(stackMenu).toBeVisible();
          return await Promise.all([header.boundingBox(), stackMenu.boundingBox()]);
        } finally {
          releaseSession();
        }
      });

      const accountAction = signedIn ? accountMenu : getStarted;
      await expect(accountAction).toBeVisible();
      await expect(languageSwitcher).toBeVisible();
      await expect(themeSwitcher).toBeVisible();
      if (signedIn) {
        await expect(getStarted).toHaveCount(0);
      } else {
        await expect(getStarted).toHaveAttribute("href", /\/sign-in\/?$/);
      }
      expect(await Promise.all([header.boundingBox(), stackMenu.boundingBox()])).toEqual(initialBounds);

      const [languageBox, themeBox, accountBox] = await Promise.all([
        languageSwitcher.boundingBox(),
        themeSwitcher.boundingBox(),
        accountAction.boundingBox()
      ]);
      if (!languageBox || !themeBox || !accountBox) {
        throw new Error("Expected all desktop controls to have layout boxes.");
      }
      const switcherGap = themeBox.x - (languageBox.x + languageBox.width);
      expect(accountBox.x - (themeBox.x + themeBox.width)).toBeCloseTo(switcherGap);

      if (signedIn) {
        await accountMenu.press("Enter");
        await expect(page.getByRole("menu")).toContainText(user.name);
      }
    });
  }
}

test("shows the desktop controls when the session request fails", async ({ page }) => {
  await page.route("**/_serverFn/**", (route) => route.abort("failed"));
  await page.goto("./");

  const header = page.getByRole("banner");
  await expect(header.getByRole("button", { name: "Switch language" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Toggle theme" })).toBeVisible();
  await expect(header.getByRole("link", { name: "Get Started" })).toBeVisible();
});
