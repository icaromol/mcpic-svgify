import { expect, test } from "@playwright/test";

import { LANGUAGE_PAIRS } from "../src/ui/language-select";

test("the language selector takes the EN logo page to its PT twin and back", async ({
  page,
}) => {
  await page.goto("/vectorize-logo/");
  await page.locator("#language-select").selectOption("pt-BR");
  await expect(page).toHaveURL(/\/converta-logo-pra-svg$/);

  await page.locator("#language-select").selectOption("en");
  await expect(page).toHaveURL(/\/vectorize-logo$/);
});

test("the selector map pairs each English landing page with a Portuguese one", () => {
  expect(LANGUAGE_PAIRS.map((p) => [p.en, p.pt])).toEqual([
    ["/vectorize-logo", "/converta-logo-pra-svg"],
    ["/png-to-svg", "/converter-png-para-svg"],
    ["/image-to-svg", "/transformar-imagem-em-svg"],
    ["/privacy-check", "/verificar-privacidade"],
  ]);
});
