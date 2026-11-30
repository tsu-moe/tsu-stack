import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

for (const [path, submitLabel] of [
  ["./sign-in", "Sign In"],
  ["./create-an-account", "Create Account"]
] as const) {
  test(`${path} keeps credential fields disabled before hydration`, async ({ page }) => {
    await page.goto(path);

    const password = page.getByLabel("Password", { exact: true });
    const form = page.locator("form").filter({ has: password });
    await expect(form).toHaveAttribute("method", "post");
    await expect(form.getByLabel("Email", { exact: true })).toBeDisabled();
    await expect(password).toBeDisabled();
    await expect(form.getByRole("button", { name: submitLabel, exact: true })).toBeDisabled();
  });
}
