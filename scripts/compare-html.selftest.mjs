// Proves the HTML comparison can fail: runs the real CLI on a page that must pass and on nine
// copies, each with one planted defect. A comparison that was never seen failing proves nothing.
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { moveToPt, PAGES } from "./compare-html.mjs";

const referenceDir = process.argv[2];
if (!referenceDir) {
  console.error(
    "usage: node scripts/compare-html.selftest.mjs <reference-dir (a build of main)>",
  );
  process.exit(2);
}

const read = (page) =>
  readFileSync(join(referenceDir, `${page.replace(/^pt\//, "")}.html`), "utf8");

const mustHave = (text, needle) => {
  if (!text.includes(needle))
    throw new Error(`selftest fixture lost its anchor: ${needle}`);
  return needle;
};

const PT = "pt/verificar-privacidade";
const cases = [
  ["passes: identical pages", 0, "vectorize-logo", (html) => html],
  [
    "fails: one word changed in the text",
    1,
    "vectorize-logo",
    (html) =>
      html.replace(
        mustHave(html, "scales without blur"),
        "scales without blurs",
      ),
  ],
  [
    "fails: one class removed",
    1,
    "vectorize-logo",
    (html) => html.replace(mustHave(html, 'class="prose"'), ""),
  ],
  [
    "fails: a link points somewhere else",
    1,
    "vectorize-logo",
    (html) =>
      html.replace(
        mustHave(html, 'href="/png-to-svg"'),
        'href="/png-to-svg-2"',
      ),
  ],
  [
    "fails: one section less",
    1,
    "vectorize-logo",
    (html) => {
      const start = html.indexOf(
        mustHave(
          html,
          '<section class="ruled" aria-labelledby="related-pages">',
        ),
      );
      const end = html.indexOf("</section>", start) + "</section>".length;
      return html.slice(0, start) + html.slice(end);
    },
  ],
  [
    "fails: one hreflang more",
    1,
    "vectorize-logo",
    (html) =>
      html.replace(
        mustHave(html, '<link rel="alternate" hreflang="x-default"'),
        '<link rel="alternate" hreflang="es" href="https://open-svgify.vercel.app/x" /><link rel="alternate" hreflang="x-default"',
      ),
  ],
  [
    "fails: one word changed in a Portuguese page",
    1,
    PT,
    (html) =>
      html.replace(
        mustHave(html, "Vetorizar logo em SVG"),
        "Vetorizar logos em SVG",
      ),
  ],
  [
    "fails: canonical of a Portuguese page without /pt/",
    1,
    PT,
    (html) =>
      html.replace(
        mustHave(
          html,
          '<link rel="canonical" href="https://open-svgify.vercel.app/pt/verificar-privacidade"',
        ),
        '<link rel="canonical" href="https://open-svgify.vercel.app/verificar-privacidade"',
      ),
  ],
  [
    "fails: hreflang pt-BR still points at the old url",
    1,
    PT,
    (html) =>
      html.replace(
        mustHave(
          html,
          'hreflang="pt-BR" href="https://open-svgify.vercel.app/pt/verificar-privacidade"',
        ),
        'hreflang="pt-BR" href="https://open-svgify.vercel.app/verificar-privacidade"',
      ),
  ],
  [
    "fails: an internal link to a Portuguese page forgot /pt/",
    1,
    PT,
    (html) =>
      html.replace(
        mustHave(html, 'href="/pt/converta-logo-pra-svg"'),
        'href="/converta-logo-pra-svg"',
      ),
  ],
];

const root = mkdtempSync(join(tmpdir(), "compare-html-"));
let wrong = 0;
try {
  let n = 0;
  for (const [name, expected, target, mutate] of cases) {
    const candidate = join(root, String(n++));
    for (const page of PAGES) {
      const path = join(candidate, `${page}.html`);
      mkdirSync(dirname(path), { recursive: true });
      const original = moveToPt(read(page));
      writeFileSync(path, page === target ? mutate(original) : original);
    }
    const { status } = spawnSync(
      process.execPath,
      ["scripts/compare-html.mjs", referenceDir, candidate],
      { stdio: "ignore" },
    );
    const ok = status === expected;
    if (!ok) wrong++;
    console.log(
      `${ok ? "ok  " : "FAIL"} ${name} (rc=${status}, expected ${expected})`,
    );
  }
  const { status } = spawnSync(process.execPath, ["scripts/compare-html.mjs"], {
    stdio: "ignore",
  });
  const ok = status === 2;
  if (!ok) wrong++;
  console.log(
    `${ok ? "ok  " : "FAIL"} without directories (rc=${status}, expected 2)`,
  );
} finally {
  rmSync(root, { force: true, recursive: true });
}
process.exit(wrong ? 1 : 0);
