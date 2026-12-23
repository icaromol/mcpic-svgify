import { expect, test } from "@playwright/test";

import { LANGUAGE_PAIRS } from "../src/ui/language-select";

test("the language selector takes the EN logo page to its PT twin and back", async ({
  page,
}) => {
  await page.goto("/vectorize-logo/");
  await page.locator("#language-select").selectOption("pt-BR");
  await expect(page).toHaveURL(/\/pt\/converta-logo-pra-svg$/);

  await page.locator("#language-select").selectOption("en");
  await expect(page).toHaveURL(/\/vectorize-logo$/);
});

test("the selector map pairs each English landing page with a Portuguese one", () => {
  expect(LANGUAGE_PAIRS.map((p) => [p.en, p.pt])).toEqual([
    ["/", "/pt"],
    ["/vectorize-logo", "/pt/converta-logo-pra-svg"],
    ["/png-to-svg", "/pt/converter-png-para-svg"],
    ["/image-to-svg", "/pt/transformar-imagem-em-svg"],
    ["/privacy-check", "/pt/verificar-privacidade"],
  ]);
});

test("the language selector takes the English home to the Portuguese home and back", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#language-select").selectOption("pt-BR");
  await expect(page).toHaveURL("/pt");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  await page.locator("#language-select").selectOption("en");
  await expect(page).toHaveURL("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
