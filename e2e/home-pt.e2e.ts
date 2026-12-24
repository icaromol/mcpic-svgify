import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const fixture = fileURLToPath(
  new URL("./fixtures/sample.png", import.meta.url),
);

const device = "section[aria-labelledby='what-stays-on-your-device']";

test("the Portuguese home converts a PNG in the browser, in Portuguese", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith("http://localhost"))
      requests.push(r.url());
  });
  await page.goto("/pt");
  await expect(page.locator("h1")).toHaveText("Converta sua imagem em SVG");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await page.locator("#file").setInputFiles(fixture);
  await expect(page.locator("#result")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("#download")).toBeEnabled();
  await expect(page.locator("#download")).toContainText("Baixar");
  await expect(page.locator("#details")).toContainText("nós");
  expect(requests).toEqual([]);
});

test("the Portuguese home mirrors the English home sections and anchors", async ({
  page,
}) => {
  const sections = async (path: string) => {
    await page.goto(path);
    return page
      .locator("main [aria-labelledby]")
      .evaluateAll((nodes) =>
        nodes.map((n) => n.getAttribute("aria-labelledby")),
      );
  };
  const ids = async (path: string) => {
    await page.goto(path);
    return page
      .locator("main [id]")
      .evaluateAll((nodes) => nodes.map((n) => n.id));
  };

  const en = await sections("/");
  expect(await sections("/pt")).toEqual(en);
  expect(en).toContain("what-stays-on-your-device");
  expect(await ids("/pt")).toEqual(await ids("/"));
});

test("both homes link their own privacy check page", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.locator(`${device} a[href="/privacy-check"]`)).toHaveCount(
    1,
  );

  await page.goto("/pt");
  await expect(
    page.locator(`${device} a[href="/pt/verificar-privacidade"]`),
  ).toHaveCount(1);
  expect((await request.get("/pt/verificar-privacidade")).status()).toBe(200);
});

test("the Portuguese home points its cases at the Portuguese pages", async ({
  page,
  request,
}) => {
  await page.goto("/pt");
  for (const href of [
    "/pt/converta-logo-pra-svg",
    "/pt/converter-png-para-svg",
    "/pt/transformar-imagem-em-svg",
  ]) {
    await expect(page.locator(`.cases a[href="${href}"]`)).toHaveCount(1);
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

test("the Portuguese home keeps the privacy promise of the English one", async ({
  page,
}) => {
  await page.goto("/pt");
  await expect(page.locator(device)).toContainText(
    "nunca sai do seu dispositivo",
  );
  await expect(page.locator(device)).toContainText("não grava cookies");
  await expect(page.locator(device)).toContainText("Content-Security-Policy");
  await expect(page.locator(device)).toContainText(
    "Isso cobre só a sua sessão",
  );
  await expect(page.locator("body")).not.toContainText(
    /sem analytics|sem rastreamento/i,
  );
});

test("the Portuguese home shows the same figures as the English one", async ({
  page,
}) => {
  await page.goto("/pt");
  const results = page.locator(".results");
  for (const figure of ["988 B", "1,6 KB", "0,7 s", "11,7 s", "34,5 KB", "535"])
    await expect(results).toContainText(figure);
  await expect(page.locator(".warn")).toContainText("500");

  const numbers = async (path: string) => {
    await page.goto(path);
    const text = (await page.locator("body").textContent()) ?? "";
    return [
      ...new Set(
        (text.match(/[0-9]+(?:[.,][0-9]+)*/g) ?? []).map((n) =>
          n.replace(",", "."),
        ),
      ),
    ].sort();
  };
  const en = await numbers("/");
  expect(en.length).toBeGreaterThan(20);
  expect(await numbers("/pt")).toEqual(en);
});
