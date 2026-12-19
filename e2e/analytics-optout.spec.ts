import { expect, test } from "@playwright/test";

// The real Vercel script exists only on Vercel. This stub stands in for it: it takes the
// beforeSend the site registered through window.va and runs a page view through it, so
// the test fails if the site registers a filter that lets the event through (or none).
const STUB = `
(() => {
  const queue = window.vaq || [];
  let filter = null;
  for (const call of queue) {
    if (call[0] === "beforeSend") filter = call[1];
  }
  const view = { type: "pageview", url: location.href };
  const out = filter ? filter(view) : view;
  window.__sent = out === null ? [] : [out];
  window.__filtered = filter !== null;
})();
`;

async function sentEvents(page: import("@playwright/test").Page, path: string) {
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: STUB }),
  );
  await page.goto(path);
  await page.waitForFunction(() => "__sent" in window);
  return page.evaluate(() => ({
    sent: (window as unknown as { __sent: unknown[] }).__sent.length,
    filtered: (window as unknown as { __filtered: boolean }).__filtered,
    search: location.search,
    href: location.href,
  }));
}

test("a normal visit is counted: the page view goes through the filter untouched", async ({
  page,
}) => {
  const result = await sentEvents(page, "/png-to-svg/");
  expect(result.filtered, "the site registers a beforeSend").toBe(true);
  expect(result.sent).toBe(1);
});

test("?va-disable=1 turns the filter on, cleans the URL and drops the page view", async ({
  page,
}) => {
  const result = await sentEvents(page, "/png-to-svg/?lang=x&va-disable=1");
  expect(result.sent).toBe(0);
  expect(result.search).toBe("?lang=x");
  expect(await page.evaluate(() => localStorage.getItem("va-disable"))).toBe(
    "1",
  );
});

test("the filter survives a reload, and ?va-disable=0 turns it off again", async ({
  page,
}) => {
  await sentEvents(page, "/vectorize-logo/?va-disable=1");
  await page.reload();
  await page.waitForFunction(() => "__sent" in window);
  expect(
    await page.evaluate(
      () => (window as unknown as { __sent: unknown[] }).__sent.length,
    ),
  ).toBe(0);

  await page.goto("/vectorize-logo/?va-disable=0");
  await page.waitForFunction(() => "__sent" in window);
  expect(
    await page.evaluate(
      () => (window as unknown as { __sent: unknown[] }).__sent.length,
    ),
  ).toBe(1);
  expect(
    await page.evaluate(() => localStorage.getItem("va-disable")),
  ).toBeNull();
});
