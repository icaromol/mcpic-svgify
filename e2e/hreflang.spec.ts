import { expect, test } from "@playwright/test";

const en = "https://open-svgify.vercel.app/vectorize-logo";
const pt = "https://open-svgify.vercel.app/converta-logo-pra-svg";

async function alternates(page: import("@playwright/test").Page) {
  return page
    .locator('link[rel="alternate"][hreflang]')
    .evaluateAll((links) =>
      Object.fromEntries(
        links.map((l) => [l.getAttribute("hreflang"), l.getAttribute("href")]),
      ),
    );
}

test("the EN and PT-BR logo pages declare each other with hreflang", async ({
  page,
}) => {
  const expected = { en, "pt-BR": pt, "x-default": en };

  await page.goto("/vectorize-logo/");
  expect(await alternates(page)).toEqual(expected);

  await page.goto("/converta-logo-pra-svg/");
  expect(await alternates(page)).toEqual(expected);
});
