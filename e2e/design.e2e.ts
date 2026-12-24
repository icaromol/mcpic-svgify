import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

// The nine pages of the site, light and dark, at the three widths the design
// brief calls out. These tests guard the design contract: colours come from the
// brand kit, the page never scrolls sideways, the theme selector works and
// persists, and keyboard focus stays visible on the first screen.

const pages = [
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
];

const viewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "desktop", width: 1366, height: 900 },
];

const themes = ["light", "dark"] as const;

type Rgb = { r: number; g: number; b: number };

function parseHex(hex: string): Rgb {
  const value = hex.replace("#", "");
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function rgbKey(color: Rgb): string {
  return `${color.r},${color.g},${color.b}`;
}

// Read the palette from the brand kit instead of hard-coding it, so a token
// change updates the guard in one place.
const tokens = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../brand/tokens.json", import.meta.url)),
    "utf8",
  ),
) as { color: Record<string, string> };
const palette = Object.values(tokens.color).map((hex) => rgbKey(parseHex(hex)));

type Violation = {
  selector: string;
  property: "color" | "background-color";
  value: string;
};

async function collectColourViolations(
  page: import("@playwright/test").Page,
): Promise<Violation[]> {
  return page.evaluate((allowed: string[]) => {
    const allowedSet = new Set(allowed);
    const violations: {
      selector: string;
      property: "color" | "background-color";
      value: string;
    }[] = [];

    function selectorFor(element: Element): string {
      const tag = element.tagName.toLowerCase();
      const id = element.id ? `#${element.id}` : "";
      const cls =
        typeof element.className === "string" && element.className.trim()
          ? `.${element.className.trim().split(/\s+/).join(".")}`
          : "";
      return `${tag}${id}${cls}`;
    }

    function keyOf(value: string): string | null {
      const match = value.match(
        /^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)$/,
      );
      if (!match) return null;
      const [, r, g, b, a] = match;
      if (r === undefined || g === undefined || b === undefined) return null;
      const alpha = a === undefined ? 1 : Number.parseFloat(a);
      // Fully transparent is not a visible colour; tints built with color-mix
      // keep the token's RGB and only change the alpha, which is allowed.
      if (alpha === 0) return null;
      return `${Number.parseInt(r, 10)},${Number.parseInt(g, 10)},${Number.parseInt(b, 10)}`;
    }

    for (const element of document.body.querySelectorAll("*")) {
      // Skip anything not rendered on load (hidden status/error/warning
      // states); this guard is about the colours the visitor actually sees.
      if (element.getClientRects().length === 0) continue;
      const style = getComputedStyle(element);
      for (const property of ["color", "background-color"] as const) {
        const value = style.getPropertyValue(property);
        const key = keyOf(value);
        if (key === null) continue;
        if (!allowedSet.has(key)) {
          violations.push({ selector: selectorFor(element), property, value });
        }
      }
    }
    return violations;
  }, palette);
}

for (const path of pages) {
  for (const theme of themes) {
    for (const viewport of viewports) {
      test(`${path} stays on kit colours and inside the viewport (${theme} ${viewport.name})`, async ({
        page,
      }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.emulateMedia({ colorScheme: theme });
        await page.addInitScript((value) => {
          try {
            localStorage.setItem("theme", value);
          } catch {
            // Storage unavailable: the system theme still applies.
          }
        }, theme);
        await page.goto(path);

        const violations = await collectColourViolations(page);
        expect(
          violations.map((v) => `${v.selector} ${v.property}: ${v.value}`),
        ).toEqual([]);

        const overflow = await page.evaluate(() => {
          const root = document.documentElement;
          return {
            scrollWidth: root.scrollWidth,
            clientWidth: root.clientWidth,
          };
        });
        expect(overflow.scrollWidth).toBeLessThanOrEqual(
          overflow.clientWidth + 1,
        );
      });
    }
  }
}

for (const path of pages) {
  test(`${path} theme selector toggles and persists`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(path);

    const html = page.locator("html");
    const trigger = page.locator("#theme-button");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.locator('[data-theme="dark"]').click();
    await expect(html).toHaveClass(/dark/);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
      "dark",
    );

    await page.reload();
    await expect(html).toHaveClass(/dark/);

    await page.locator("#theme-button").click();
    await page.locator('[data-theme="light"]').click();
    await expect(html).not.toHaveClass(/dark/);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
      "light",
    );

    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
  });
}

for (const path of pages) {
  for (const viewport of viewports) {
    test(`${path} shows visible focus while tabbing the first screen (${viewport.name})`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto(path);

      const firstScreen = await page.evaluate(() =>
        Math.max(window.innerHeight, 1),
      );
      let focusSeen = 0;
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press("Tab");
        const focus = await page.evaluate((screenHeight) => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          const style = getComputedStyle(element);
          const outlineVisible =
            style.outlineStyle !== "none" &&
            style.outlineWidth !== "0px" &&
            style.outlineStyle !== "";
          const boxShadowVisible = style.boxShadow !== "none";
          const rect = element.getBoundingClientRect();
          return {
            selector: `${element.tagName.toLowerCase()}${
              element.id ? `#${element.id}` : ""
            }`,
            visible: outlineVisible || boxShadowVisible,
            onFirstScreen: rect.top < screenHeight,
          };
        }, firstScreen);
        if (focus?.onFirstScreen) {
          focusSeen += 1;
          expect(
            focus.visible,
            `${focus.selector} has no visible focus ring`,
          ).toBe(true);
        }
      }
      expect(
        focusSeen,
        "no focusable element reached on the first screen",
      ).toBeGreaterThan(0);
    });
  }
}
