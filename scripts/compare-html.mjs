// node scripts/compare-html.mjs <reference-dir> <candidate-dir>
// The reference is a build of main (flat layout: <slug>.html). The four Portuguese pages moved to
// pt/<slug>.html, so before comparing, their old URLs in the reference (canonical, hreflang, internal
// links, JSON-LD url) are rewritten to the /pt/ URLs. A candidate that forgot a prefix still fails.
// Proves that two builds emit the same pages. Every page is tokenized into tags (attributes
// sorted), text (whitespace collapsed) and comments, then compared token by token. The body is
// compared in order. The head is compared as a sorted set: the order of <meta> and <link> there
// changes nothing the visitor sees. Two differences are accepted because the build tool changes
// them on purpose: the page script and the stylesheet get a hashed name under /assets/, and the
// stylesheet and the module script lose `crossorigin`. Anything else is reported and fails the run.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const PT_SLUGS = [
  "converta-logo-pra-svg",
  "verificar-privacidade",
  "converter-png-para-svg",
  "transformar-imagem-em-svg",
];

export const PAGES = [
  "png-to-svg",
  "vectorize-logo",
  "privacy-check",
  "svg-converter",
  "image-to-svg",
  "vs/pngtosvg",
  ...PT_SLUGS.map((slug) => `pt/${slug}`),
];

/** Rewrites the old Portuguese URLs of a main build to the /pt/ ones the candidate must have. */
export function moveToPt(html) {
  return PT_SLUGS.reduce(
    (text, slug) =>
      text.replace(
        new RegExp(
          String.raw`(https://open-svgify\.vercel\.app/|href="/)${slug}(?![\w-])`,
          "g",
        ),
        `$1pt/${slug}`,
      ),
    html,
  );
}

const RAW_TEXT = new Set(["script", "style"]);
const TOKEN =
  /<!--([\s\S]*?)-->|<!doctype[^>]*>|<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>/giy;
const ATTR = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;

const collapse = (text) => text.replace(/\s+/g, " ").trim();

function attributes(source) {
  const list = [];
  for (const [, name, double, single] of source.matchAll(ATTR)) {
    list.push(`${name.toLowerCase()}="${double ?? single ?? ""}"`);
  }
  return list.sort().join(" ");
}

/** Turns an HTML string into canonical tokens. Throws on markup it does not understand. */
export function tokenize(html) {
  const tokens = [];
  let position = 0;
  const pushText = (text) => {
    const value = collapse(text);
    if (value) tokens.push(value);
  };
  while (position < html.length) {
    const next = html.indexOf("<", position);
    if (next === -1) {
      pushText(html.slice(position));
      break;
    }
    pushText(html.slice(position, next));
    TOKEN.lastIndex = next;
    const match = TOKEN.exec(html);
    if (!match) {
      throw new Error(
        `cannot tokenize near: ${html.slice(next, next + 80).replace(/\s+/g, " ")}`,
      );
    }
    position = TOKEN.lastIndex;
    const [whole, comment, closing, opening, attrs] = match;
    if (comment !== undefined) tokens.push(`<!--${collapse(comment)}-->`);
    else if (whole.toLowerCase().startsWith("<!doctype"))
      tokens.push("<!doctype>");
    else if (closing) tokens.push(`</${closing.toLowerCase()}>`);
    else {
      const name = opening.toLowerCase();
      const attrText = attributes(attrs);
      tokens.push(`<${name}${attrText ? ` ${attrText}` : ""}>`);
      if (RAW_TEXT.has(name)) {
        const end = html.toLowerCase().indexOf(`</${name}`, position);
        if (end === -1) throw new Error(`unclosed <${name}>`);
        pushText(html.slice(position, end));
        position = end;
      }
    }
  }
  return tokens;
}

const isAsset = (value) => /^\/assets\/[^"]+\.(js|css)$/.test(value);

/** Maps the two accepted build differences to one shape so they compare equal. */
function normalizeToken(token) {
  if (token.startsWith("<script ") && token.includes('type="module"')) {
    return token
      .replace(/ ?crossorigin=""/, "")
      .replace(/src="[^"]+"/, (src) =>
        isAsset(src.slice(5, -1)) || src === 'src="/src/main.ts"'
          ? 'src="<main-script>"'
          : src,
      );
  }
  if (token.startsWith("<link ") && token.includes('rel="stylesheet"')) {
    return token
      .replace(/ ?crossorigin=""/, "")
      .replace(/href="\/assets\/[^"]+\.css"/, 'href="<main-style>"');
  }
  return token;
}

/** Splits tokens at <head>/<body> so each part can be compared its own way. */
function parts(tokens) {
  const headStart = tokens.indexOf("<head>");
  const headEnd = tokens.indexOf("</head>");
  if (headStart < 0 || headEnd < 0)
    throw new Error("page has no <head>…</head>");
  const bodyStart = tokens.findIndex((token) => token.startsWith("<body"));
  return {
    before: tokens.slice(0, headStart + 1),
    head: tokens.slice(headStart + 1, headEnd),
    middle: tokens.slice(headEnd, bodyStart + 1),
    body: tokens.slice(bodyStart + 1),
  };
}

// The Vite build removed the page script from <body> and put it in <head>. Astro leaves it
// where the layout puts it. Moving every module script out of <body> makes the two comparable.
function relocateModuleScripts(part) {
  const scripts = [];
  const rest = [];
  for (let index = 0; index < part.body.length; index++) {
    const token = part.body[index];
    if (token.startsWith("<script ") && token.includes('type="module"')) {
      scripts.push(token);
      if (part.body[index + 1] === "</script>") {
        scripts.push("</script>");
        index++;
      }
      continue;
    }
    rest.push(token);
  }
  return { ...part, head: [...part.head, ...scripts], body: rest };
}

export function compare(reference, candidate) {
  const a = relocateModuleScripts(parts(tokenize(reference)));
  const b = relocateModuleScripts(parts(tokenize(candidate)));
  const problems = [];

  const left = a.head.map(normalizeToken);
  const right = b.head.map(normalizeToken);
  const count = (list) => {
    const map = new Map();
    for (const token of list) map.set(token, (map.get(token) ?? 0) + 1);
    return map;
  };
  const leftCount = count(left);
  const rightCount = count(right);
  for (const [token, n] of leftCount) {
    if (rightCount.get(token) !== n)
      problems.push(`head: only in reference (${n}x): ${token.slice(0, 160)}`);
  }
  for (const [token, n] of rightCount) {
    if (leftCount.get(token) !== n)
      problems.push(`head: only in candidate (${n}x): ${token.slice(0, 160)}`);
  }

  for (const [name, x, y] of [
    ["before head", a.before, b.before],
    ["between head and body", a.middle, b.middle],
  ]) {
    if (x.join("\n") !== y.join("\n"))
      problems.push(`${name}: ${x.join(" ")} != ${y.join(" ")}`);
  }

  const length = Math.max(a.body.length, b.body.length);
  for (let index = 0; index < length; index++) {
    if (a.body[index] !== b.body[index]) {
      const context = (list) => list.slice(index, index + 3).join(" | ");
      problems.push(
        `body token ${index}: reference "${context(a.body).slice(0, 200)}" != candidate "${context(b.body).slice(0, 200)}"`,
      );
      break;
    }
  }
  return problems;
}

function main() {
  const [referenceDir, candidateDir] = process.argv.slice(2);
  if (!referenceDir || !candidateDir) {
    console.error(
      "usage: node scripts/compare-html.mjs <reference-dir> <candidate-dir>",
    );
    process.exit(2);
  }
  let failed = 0;
  console.log("page | differences");
  for (const page of PAGES) {
    const referencePath = join(
      referenceDir,
      `${page.replace(/^pt\//, "")}.html`,
    );
    const candidatePath = join(candidateDir, `${page}.html`);
    if (!existsSync(referencePath) || !existsSync(candidatePath)) {
      console.log(`${page} | MISSING ${referencePath} or ${candidatePath}`);
      failed++;
      continue;
    }
    const problems = compare(
      moveToPt(readFileSync(referencePath, "utf8")),
      readFileSync(candidatePath, "utf8"),
    );
    console.log(`${page} | ${problems.length}`);
    for (const problem of problems) console.log(`    ${problem}`);
    if (problems.length > 0) failed++;
  }
  console.log(
    failed === 0
      ? `Compare passed: ${PAGES.length} pages, 0 differences.`
      : `Compare failed: ${failed} of ${PAGES.length} pages differ.`,
  );
  process.exit(failed === 0 ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
