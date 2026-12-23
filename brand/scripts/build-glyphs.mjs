// Renders the pixel glyphs from brand/glyphs.json into HTML.
//
//   node brand/scripts/build-glyphs.mjs           rewrite the glyph blocks in the home page and the PT-BR page
//   node brand/scripts/build-glyphs.mjs --check   exit 1 if a block is out of date
//
// In the page, a glyph is a pair of comment markers around the generated <svg>:
//
//   <!-- glyph:lock -->...<!-- /glyph -->
//   <!-- glyph:chevron class="extra" -->...<!-- /glyph -->
//
// `class` adds classes to the svg. Edit glyphs.json, never the generated <svg>.
// The same file and script work in every project of the family, so a glyph
// drawn once appears the same everywhere.

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const MARKER =
  /<!--\s*glyph:([\w-]+)(?:\s+class="([^"]*)")?\s*-->[\s\S]*?<!--\s*\/glyph\s*-->/g;

/** One glyph as an inline <svg>. Pure: same input, same output. */
export function renderGlyph(name, glyphs, extraClass = "") {
  const g = glyphs[name];
  if (!g || name.startsWith("$")) throw new Error(`Unknown glyph "${name}"`);
  const [w, h] = g.grid;
  const cls = [g.class, extraClass].filter(Boolean).join(" ");
  const rects = g.rects
    .map(([x, y, rw, rh, opacity]) => {
      const fade = opacity === undefined ? "" : ` fill-opacity="${opacity}"`;
      return `<rect x="${x}" y="${y}" width="${rw}" height="${rh}"${fade}/>`;
    })
    .join("");
  // .glyph gets fill and crisp edges from CSS; the other classes carry them here.
  const paint = g.class.includes("glyph")
    ? ""
    : ' fill="currentColor" shape-rendering="crispEdges"';
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"${paint}>${rects}${g.extra ?? ""}</svg>`;
}

/** Rewrites every glyph block in an HTML string. */
export function syncGlyphs(html, glyphs) {
  return html.replace(MARKER, (_all, name, extraClass = "") => {
    const attr = extraClass ? ` class="${extraClass}"` : "";
    return `<!-- glyph:${name}${attr} -->${renderGlyph(name, glyphs, extraClass)}<!-- /glyph -->`;
  });
}

async function main() {
  const check = process.argv.includes("--check");
  const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const targets = files.length
    ? files
    : [
        "astro/src/pages/index.astro",
        "astro/src/content/pt/converta-logo-pra-svg.html",
        "astro/src/content/pt/index.html",
      ];
  const glyphs = JSON.parse(await readFile(`${root}brand/glyphs.json`, "utf8"));
  let stale = 0;
  for (const file of targets) {
    const path = `${root}${file}`;
    const before = await readFile(path, "utf8");
    const after = syncGlyphs(before, glyphs);
    if (before === after) continue;
    stale += 1;
    if (check) console.error(`${file}: glyph blocks are out of date`);
    else await writeFile(path, after);
  }
  if (check && stale) process.exit(1);
  if (!check)
    console.log(
      `glyphs: ${targets.length - stale} up to date, ${stale} rewritten`,
    );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
