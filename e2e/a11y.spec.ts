import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Q-005: WCAG 2.1 AA, checked with axe on the home page and every SEO page.
const pages = [
  "/",
  "/pt/",
  "/png-to-svg/",
  "/vectorize-logo/",
  "/svg-converter/",
  "/image-to-svg/",
  "/vs/pngtosvg/",
  "/pt/converta-logo-pra-svg/",
  "/pt/verificar-privacidade/",
  "/privacy-check/",
  "/pt/converter-png-para-svg/",
  "/pt/transformar-imagem-em-svg/",
];

for (const path of pages) {
  test(`${path} has no WCAG 2.1 AA violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`),
    ).toEqual([]);
  });
}
