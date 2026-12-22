import { describe, expect, it } from "vitest";
import indexHtml from "../astro/src/pages/index.astro?raw";
import glyphsJson from "../brand/glyphs.json?raw";
import {
  renderGlyph,
  syncGlyphs,
  // @ts-expect-error plain .mjs, without type declarations
} from "../brand/scripts/build-glyphs.mjs";

const glyphs = JSON.parse(glyphsJson);
const names = Object.keys(glyphs).filter((name) => !name.startsWith("$"));

describe("renderGlyph", () => {
  it("draws one rect per block on the glyph grid", () => {
    for (const name of names) {
      const svg: string = renderGlyph(name, glyphs);
      const [w, h] = glyphs[name].grid;
      expect(svg).toContain(`viewBox="0 0 ${w} ${h}"`);
      expect(svg.match(/<rect /g)).toHaveLength(glyphs[name].rects.length);
      expect(svg).toContain('aria-hidden="true"');
    }
  });

  it("keeps every block inside its grid", () => {
    for (const name of names) {
      const [w, h] = glyphs[name].grid;
      for (const [x, y, rw, rh] of glyphs[name].rects) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + rw).toBeLessThanOrEqual(w);
        expect(y + rh).toBeLessThanOrEqual(h);
      }
    }
  });

  it("fades only with an explicit opacity", () => {
    const svg: string = renderGlyph("code", glyphs);
    expect(svg).toContain('fill-opacity="0.34"');
    expect(renderGlyph("chevron", glyphs)).toMatch(/<rect [^>]*fill-opacity/);
  });

  it("adds the extra class, and fails on an unknown glyph", () => {
    expect(renderGlyph("lock", glyphs, "mine")).toContain(
      'class="glyph g7x7 mine"',
    );
    expect(() => renderGlyph("nope", glyphs)).toThrow('Unknown glyph "nope"');
  });
});

describe("syncGlyphs", () => {
  it("fills an empty marker pair and is idempotent", () => {
    const once: string = syncGlyphs(
      "<p><!-- glyph:lock --><!-- /glyph --></p>",
      glyphs,
    );
    expect(once).toContain("<svg");
    expect(syncGlyphs(once, glyphs)).toBe(once);
  });

  it("replaces stale markup between the markers and keeps the class option", () => {
    const html = '<!-- glyph:bolt class="x" --><svg>old</svg><!-- /glyph -->';
    const out: string = syncGlyphs(html, glyphs);
    expect(out).not.toContain("old");
    expect(out).toContain('<!-- glyph:bolt class="x" -->');
    expect(out).toContain("glyph g7x7 x");
  });
});

describe("home page", () => {
  it("has up-to-date glyph blocks (run `pnpm glyphs`)", () => {
    const html = indexHtml;
    expect(syncGlyphs(html, glyphs)).toBe(html);
  });

  it("uses only glyphs that exist, and uses each marker pair once per glyph block", () => {
    const html = indexHtml;
    const used = [...html.matchAll(/<!-- glyph:([\w-]+)/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(0);
    for (const name of used) expect(names).toContain(name);
    expect([...html.matchAll(/<!-- \/glyph -->/g)]).toHaveLength(used.length);
  });
});
