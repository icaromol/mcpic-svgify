import { expect, test } from "@playwright/test";

const origin = "https://open-svgify.vercel.app";

const pairs = [
  { en: "/vectorize-logo", pt: "/pt/converta-logo-pra-svg" },
  { en: "/png-to-svg", pt: "/pt/converter-png-para-svg" },
  { en: "/image-to-svg", pt: "/pt/transformar-imagem-em-svg" },
  { en: "/privacy-check", pt: "/pt/verificar-privacidade" },
];

async function alternates(page: import("@playwright/test").Page) {
  return page
    .locator('link[rel="alternate"][hreflang]')
    .evaluateAll((links) =>
      Object.fromEntries(
        links.map((l) => [l.getAttribute("hreflang"), l.getAttribute("href")]),
      ),
    );
}

for (const { en, pt } of pairs) {
  test(`${en} and ${pt} declare each other with hreflang`, async ({ page }) => {
    const expected = {
      en: origin + en,
      "pt-BR": origin + pt,
      "x-default": origin + en,
    };

    await page.goto(`${en}/`);
    expect(await alternates(page)).toEqual(expected);

    await page.goto(`${pt}/`);
    expect(await alternates(page)).toEqual(expected);
  });

  test(`the language selector takes ${en} to ${pt} and back`, async ({
    page,
  }) => {
    await page.goto(`${en}/`);
    await page.locator("#language-select").selectOption("pt-BR");
    await expect(page).toHaveURL(new RegExp(`${pt}$`));

    await page.locator("#language-select").selectOption("en");
    await expect(page).toHaveURL(new RegExp(`${en}$`));
  });
}

test("the English and Portuguese homes declare each other with hreflang", async ({
  page,
}) => {
  const expected = {
    en: `${origin}/`,
    "pt-BR": `${origin}/pt`,
    "x-default": `${origin}/`,
  };

  await page.goto("/");
  expect(await alternates(page)).toEqual(expected);

  await page.goto("/pt");
  expect(await alternates(page)).toEqual(expected);
});
