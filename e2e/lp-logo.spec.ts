import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

test("PT-BR logo landing converts a PNG in the browser", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith("http://localhost"))
      requests.push(r.url());
  });
  await page.goto("/pages/converta-logo-pra-svg/");
  await expect(page.locator("h1")).toHaveText("CONVERTA SEU LOGO PRA SVG");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await page
    .locator("#file")
    .setInputFiles(
      fileURLToPath(new URL("./fixtures/sample.png", import.meta.url)),
    );
  await expect(page.locator("#result")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("#download")).toBeEnabled();
  await expect(page.locator("#download")).toContainText("Baixar");
  expect(requests).toEqual([]);
});

test("PT-BR logo landing has the use cases and the MCP card, in Portuguese", async ({
  page,
  request,
}) => {
  await page.goto("/pages/converta-logo-pra-svg/");
  await expect(
    page.getByRole("heading", { name: "Use do seu jeito" }),
  ).toBeVisible();
  await expect(page.locator(".ways").first()).toContainText(
    "ainda não foi publicado",
  );
  for (const href of ["/png-to-svg", "/image-to-svg"]) {
    await expect(page.locator(`.cases a[href="${href}"]`)).toHaveCount(1);
    expect((await request.get(href)).status(), href).toBe(200);
  }
  for (const image of await page.locator(".cases img, .results img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty("complete", true);
    expect(
      await image.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThan(0);
  }
  await expect(page.locator(".results dt").first()).toHaveText(
    "Tamanho da imagem",
  );
});
