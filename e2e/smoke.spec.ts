import { expect, test } from "@playwright/test";

test("the page loads", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
});

test("critical elements are present after load", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#converter")).toBeVisible();
  await expect(page.locator("#dropzone")).toBeVisible();
  await expect(page.title()).resolves.toContain("Svgify");
});

test("theme and language controls are present", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".theme-trigger")).toBeVisible();
  await expect(page.locator("#language-select")).toBeVisible();
});

// Guards the preview server: without the vercel.json rewrites these paths fall back to
// the home page, and the a11y and design specs would test the wrong page.
const landingPages = [
  { path: "/png-to-svg/", title: "PNG to SVG" },
  { path: "/vectorize-logo/", title: "Vectorize a Logo" },
  { path: "/vs/pngtosvg/", title: "Svgify vs pngtosvg.com" },
  { path: "/converta-logo-pra-svg/", title: "Converta seu logo" },
];

for (const { path, title } of landingPages) {
  test(`${path} serves its own landing page, not the home page`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(new RegExp(title));
  });
}
