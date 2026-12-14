import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";

// SVG-7: the conversion path beyond "a format converts" (see formats.spec.ts).

function fixture(file: string): string {
  return fileURLToPath(new URL(`./fixtures/${file}`, import.meta.url));
}

async function convert(page: Page, file = "sample.png") {
  await page.setInputFiles("#file", fixture(file));
  await expect(page.locator("#result")).toBeVisible();
}

// Builds a File in the page from a fixture and fires `type` with a DataTransfer.
async function dispatchImage(page: Page, type: "drop" | "paste") {
  const base64 = readFileSync(fixture("sample.png")).toString("base64");
  await page.evaluate(
    ({ type, base64 }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const transfer = new DataTransfer();
      transfer.items.add(
        new File([bytes], "sample.png", { type: "image/png" }),
      );
      const event =
        type === "drop"
          ? new DragEvent("drop", {
              dataTransfer: transfer,
              bubbles: true,
              cancelable: true,
            })
          : new ClipboardEvent("paste", {
              clipboardData: transfer,
              bubbles: true,
              cancelable: true,
            });
      window.dispatchEvent(event);
    },
    { type, base64 },
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("downloads the SVG with the source file name", async ({ page }) => {
  await convert(page);
  await expect(page.locator("#download")).toContainText("sample.svg");

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#download").click(),
  ]);
  expect(download.suggestedFilename()).toBe("sample.svg");

  const path = await download.path();
  const content = readFileSync(path, "utf8");
  expect(content).toContain("<svg");
  expect(content).toContain("</svg>");
});

test("shows both previews and the conversion details", async ({ page }) => {
  await convert(page);
  for (const id of ["#original", "#vector"]) {
    await expect
      .poll(() =>
        page.locator(id).evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  await expect(page.locator("#details")).toHaveText(
    /^\d+ nodes · [\d.]+ (B|KB) → [\d.]+ (B|KB) · \d+\.\d s$/,
  );
});

test("a second image replaces the first result", async ({ page }) => {
  await convert(page, "sample.png");
  const firstVector = await page.locator("#vector").getAttribute("src");

  await page.setInputFiles("#file", fixture("sample.jpg"));
  await expect
    .poll(() => page.locator("#vector").getAttribute("src"))
    .not.toBe(firstVector);
  await expect(page.locator("#result")).toBeVisible();
  await expect(page.locator("#download")).toBeEnabled();
  await expect(page.locator("#download")).toContainText("sample.svg");
});

test("an unsupported file clears the previous result", async ({ page }) => {
  await convert(page);

  await page.setInputFiles("#file", {
    name: "note.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image"),
  });

  await expect(page.locator("#status")).toContainText("not supported");
  await expect(page.locator("#result")).toBeHidden();
  await expect(page.locator("#download")).toBeDisabled();
  await expect(page.locator("#details")).toHaveText("");
});

test("a corrupt image reports a decode error and shows no result", async ({
  page,
}) => {
  await page.setInputFiles("#file", {
    name: "broken.png",
    mimeType: "image/png",
    buffer: Buffer.from("this is not a real png"),
  });

  await expect(page.locator("#status")).toContainText(
    "Could not read this image",
  );
  await expect(page.locator("#result")).toBeHidden();
  await expect(page.locator("#download")).toBeDisabled();
});

test("the same file can be chosen again after an error", async ({ page }) => {
  await page.setInputFiles("#file", {
    name: "note.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("x"),
  });
  await expect(page.locator("#result")).toBeHidden();

  await convert(page);
  await expect(page.locator("#download")).toBeEnabled();
  // The input is reset after each pick, so the same file fires `change` again.
  await expect(page.locator("#file")).toHaveValue("");
  await page.setInputFiles("#file", fixture("sample.png"));
  await expect(page.locator("#download")).toBeEnabled();
  await expect(page.locator("#details")).toContainText("nodes");
});

test("accepts an image dropped on the page", async ({ page }) => {
  await dispatchImage(page, "drop");
  await expect(page.locator("#result")).toBeVisible();
  await expect(page.locator("#download")).toBeEnabled();
  await expect(page.locator("#dropzone")).not.toHaveClass(/is-over/);
});

test("accepts an image pasted from the clipboard", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "a synthetic ClipboardEvent only carries clipboardData in Chromium",
  );
  await dispatchImage(page, "paste");
  await expect(page.locator("#result")).toBeVisible();
  await expect(page.locator("#download")).toBeEnabled();
});

test("the pt-BR page converts and speaks Portuguese", async ({ page }) => {
  //  has no vercel.json rewrites: /converta-logo-pra-svg/ would fall
  // back to the English home page here, so go to the built file directly.
  await page.goto("/pages/converta-logo-pra-svg/index.html");
  await convert(page);
  await expect(page.locator("#download")).toContainText("Baixar sample.svg");
  await expect(page.locator("#details")).toContainText("nós");
});

// Web Analytics is on (#21), so a beacon is expected. The promise that stays true
// is: the image is never sent, and nothing leaves the site's own origin.
test("conversion sends no image data and talks only to its own origin", async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL as string).origin;
  const foreign: string[] = [];
  const bodies: Buffer[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("blob:") || url.startsWith("data:")) return;
    if (new URL(url).origin !== origin) foreign.push(url);
    const body = request.postDataBuffer();
    if (body) bodies.push(body);
  });

  await convert(page);
  await page.waitForLoadState("networkidle");

  const signature = readFileSync(fixture("sample.png")).subarray(0, 16);
  expect(foreign).toEqual([]);
  for (const body of bodies) {
    expect(body.includes(signature)).toBe(false);
  }
});
