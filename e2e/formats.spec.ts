import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const formats = [
  { name: "PNG", file: "sample.png" },
  { name: "JPG", file: "sample.jpg" },
  { name: "WEBP", file: "sample.webp" },
  { name: "GIF", file: "sample.gif" },
  { name: "BMP", file: "sample.bmp" },
  { name: "AVIF", file: "sample.avif" },
];

function fixture(file: string): string {
  return fileURLToPath(new URL(`./fixtures/${file}`, import.meta.url));
}

for (const format of formats) {
  test(`converts a ${format.name} image without uploading it`, async ({
    page,
  }) => {
    const uploads: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "GET") {
        uploads.push(`${request.method()} ${request.url()}`);
      }
    });

    await page.goto("/");
    await page.setInputFiles("#file", fixture(format.file));

    await expect(page.locator("#result")).toBeVisible();
    await expect(page.locator("#download")).toBeEnabled();
    await expect(page.locator("#details")).toContainText("nodes");
    await expect(page.locator("#status")).toHaveText("");
    expect(uploads).toEqual([]);
  });
}

test("shows no complexity warning for a light result", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles("#file", fixture("sample.png"));

  await expect(page.locator("#details")).toContainText("nodes");
  await expect(page.locator("#complexity")).toBeHidden();
});

test("rejects an unsupported file with a clear message", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles("#file", {
    name: "note.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image"),
  });

  await expect(page.locator("#status")).toContainText("not supported");
  await expect(page.locator("#status")).toContainText(
    "PNG, JPG, WEBP, GIF, BMP or AVIF",
  );
});
