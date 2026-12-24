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
  { path: "/pt/", title: "converta sua imagem em SVG" },
  { path: "/pt/converta-logo-pra-svg/", title: "Vetorizar logo" },
  { path: "/pt/verificar-privacidade/", title: "Confira a privacidade" },
  { path: "/privacy-check/", title: "Check Svgify.s Privacy" },
  { path: "/pt/converter-png-para-svg/", title: "Converter PNG" },
  { path: "/pt/transformar-imagem-em-svg/", title: "Transformar imagem" },
];

for (const { path, title } of landingPages) {
  test(`${path} serves its own landing page, not the home page`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(new RegExp(title));
  });
}

test("the use cases link to real pages and their images load", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const hrefs = await page
    .locator(".cases h3 a[href^='/']")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    );
  expect(hrefs).toEqual(["/vectorize-logo", "/png-to-svg", "/image-to-svg"]);
  for (const href of hrefs) {
    expect((await request.get(href)).status(), href).toBe(200);
  }

  for (const image of await page.locator(".cases img, .results img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty("complete", true);
    const width = await image.evaluate(
      (img: HTMLImageElement) => img.naturalWidth,
    );
    expect(width).toBeGreaterThan(0);
  }
});

test("the MCP card says it is in development and links the spec", async ({
  page,
}) => {
  await page.goto("/");
  const card = page.locator(".ways li", {
    hasText: "An MCP server for agents",
  });
  await expect(card).toContainText("not published yet");
  await expect(card).toContainText("cover the web app only");
  await expect(
    card.getByRole("link", { name: "Read the MCP spec" }),
  ).toHaveAttribute("href", /docs\/product\/specs\/mcp-for-agents\.md$/);
});

// The open code carries no cookies, analytics or telemetry (README). This ties that to
// what every page really does in the browser.
test("no page sets cookies, loads analytics or calls another origin", async ({
  page,
  context,
  baseURL,
}) => {
  const origin = new URL(baseURL as string).origin;
  const unexpected: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol === "blob:" || url.protocol === "data:") return;
    if (url.origin !== origin || url.pathname.startsWith("/_vercel/"))
      unexpected.push(url.href);
  });
  for (const path of [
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
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body"), path).not.toContainText(
      /web analytics|va-disable/i,
    );
  }
  expect(unexpected).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});
