import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

// SVG-39: the Inkvec WASM never gives memory back, so an idle worker is terminated after five
// minutes and created again on the next conversion. page.clock moves the five minutes without
// waiting for them.

declare global {
  interface Window {
    __workers: { created: number; terminated: number; held?: number };
  }
}

const IDLE_MS = 5 * 60 * 1000;

function fixture(file: string): string {
  return fileURLToPath(new URL(`./fixtures/${file}`, import.meta.url));
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const stats = { created: 0, terminated: 0 };
    window.__workers = stats;
    const proto = Worker.prototype;
    const post = proto.postMessage;
    const end = proto.terminate;
    const seen = new WeakSet<Worker>();

    proto.postMessage = function (
      this: Worker,
      message: unknown,
      transfer?: Transferable[] | StructuredSerializeOptions,
    ) {
      if (!seen.has(this)) {
        seen.add(this);
        stats.created += 1;
      }
      Reflect.apply(post, this, [message, transfer]);
    };
    proto.terminate = function (this: Worker) {
      stats.terminated += 1;
      end.call(this);
    };
  });
  await page.clock.install();
  await page.goto("/");
});

async function convert(page: import("@playwright/test").Page, file: string) {
  await page.setInputFiles("#file", fixture(file));
  await expect(page.locator("#result")).toBeVisible();
  await expect(page.locator("#status")).toBeHidden();
}

test("an idle worker is terminated after five minutes and created again", async ({
  page,
}) => {
  await convert(page, "sample.png");
  expect(await page.evaluate(() => window.__workers)).toEqual({
    created: 1,
    terminated: 0,
  });

  await page.clock.runFor(IDLE_MS - 1000);
  expect((await page.evaluate(() => window.__workers)).terminated).toBe(0);

  await page.clock.runFor(2000);
  expect(await page.evaluate(() => window.__workers)).toEqual({
    created: 1,
    terminated: 1,
  });

  await convert(page, "sample.jpg");
  await expect(page.locator("#details")).toContainText("2.4 KB");
  expect(await page.evaluate(() => window.__workers)).toEqual({
    created: 2,
    terminated: 1,
  });
});

test("converting again before five minutes keeps the same worker", async ({
  page,
}) => {
  await convert(page, "sample.png");
  await page.clock.runFor(IDLE_MS - 1000);

  await convert(page, "sample.jpg");
  await page.clock.runFor(IDLE_MS - 1000);

  expect(await page.evaluate(() => window.__workers)).toEqual({
    created: 1,
    terminated: 0,
  });

  await page.clock.runFor(2000);
  expect((await page.evaluate(() => window.__workers)).terminated).toBe(1);
});
