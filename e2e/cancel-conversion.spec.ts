import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

// SVG-37: dropping a second image while the first is still being traced calls cancelTrace().
// The real trace of a small fixture ends in milliseconds, so the race never happens by itself.
// This wraps window.Worker so the first worker swallows its request: the first conversion stays
// pending for as long as the test wants, with no sleep and no dependence on the engine's speed.
// The status is recorded over time, not read at the end: when the guards in convert() are missing,
// "Could not read this image (Cancelled)" shows for a moment and the second conversion clears it.

declare global {
  interface Window {
    __workers: { created: number; terminated: number; held?: number };
    __statusKinds: string[];
  }
}

function fixture(file: string): string {
  return fileURLToPath(new URL(`./fixtures/${file}`, import.meta.url));
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const stats = { created: 0, terminated: 0, held: 0 };
    window.__workers = stats;
    window.__statusKinds = [];
    new MutationObserver(() => {
      const status = document.getElementById("status");
      if (status?.dataset.kind) window.__statusKinds.push(status.dataset.kind);
    }).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });

    const proto = Worker.prototype;
    const post = proto.postMessage;
    const end = proto.terminate;
    const held = new WeakSet<Worker>();
    const seen = new WeakSet<Worker>();

    proto.postMessage = function (
      this: Worker,
      message: unknown,
      transfer?: Transferable[] | StructuredSerializeOptions,
    ) {
      if (!seen.has(this)) {
        seen.add(this);
        stats.created += 1;
        if (stats.created === 1) held.add(this);
      }
      if (held.has(this)) {
        stats.held += 1;
        return;
      }
      Reflect.apply(post, this, [message, transfer]);
    };
    proto.terminate = function (this: Worker) {
      stats.terminated += 1;
      end.call(this);
    };
  });
  await page.goto("/");
});

test("a second image cancels the conversion still in progress", async ({
  page,
}) => {
  await page.setInputFiles("#file", fixture("sample.png"));
  await expect(page.locator("#status")).toHaveAttribute("data-kind", "busy");
  await expect.poll(() => page.evaluate(() => window.__workers.held)).toBe(1);
  await expect(page.locator("#result")).toBeHidden();

  await page.setInputFiles("#file", fixture("sample.jpg"));

  await expect(page.locator("#result")).toBeVisible();
  await expect(page.locator("#details")).toContainText("2.4 KB");
  await expect(page.locator("#details")).not.toContainText("306 B");
  await expect(page.locator("#status")).toBeHidden();
  const kinds = await page.evaluate(() => window.__statusKinds);
  expect(kinds).toContain("busy");
  expect(kinds).not.toContain("error");

  const workers = await page.evaluate(() => window.__workers);
  expect(workers.terminated).toBe(1);
  expect(workers.created).toBe(2);
});
