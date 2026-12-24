// Fails when the production build contains third-party analytics or tracking code.
// Same-origin Vercel Web Analytics (/_vercel/insights) is allowed on purpose.
// This keeps an unexpected dependency from adding a tracker silently.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIST = "dist";

const FORBIDDEN = [
  "google-analytics",
  "googletagmanager",
  "googlesyndication",
  "doubleclick.net",
  "analytics.google",
  "plausible",
  "segment.com",
  "segment.io",
  "cdn.segment",
  "mixpanel",
  "posthog",
  "hotjar",
  "fullstory",
  "heap-analytics",
  "heapanalytics",
  "amplitude.com",
  "matomo",
  "clarity.ms",
  "sentry.io",
  "datadoghq",
  "newrelic",
];

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else yield path;
  }
}

let scanned = 0;
const hits = [];
try {
  for (const path of files(DIST)) {
    const text = readFileSync(path).toString("latin1");
    scanned++;
    for (const needle of FORBIDDEN) {
      if (text.toLowerCase().includes(needle.toLowerCase())) {
        hits.push(`${path}: ${needle}`);
      }
    }
  }
} catch (error) {
  console.error(
    `Cannot read ${DIST}/ (run "pnpm build" first): ${error.message}`,
  );
  process.exit(2);
}

if (scanned === 0) {
  console.error(`${DIST}/ is empty (run "pnpm build" first).`);
  process.exit(2);
}
if (hits.length > 0) {
  console.error(
    `Analytics or tracking references found in the build:\n${hits.join("\n")}`,
  );
  process.exit(1);
}
console.log(`Dist check passed: ${scanned} files, no analytics references.`);

// Astro emits one <route>.html per page (build.format "file"). A rewrite pointing at a file
// that does not exist only breaks in production, not in the build.
const rewrites = JSON.parse(readFileSync("vercel.json", "utf8")).rewrites ?? [];
const broken = rewrites
  .map((rewrite) => rewrite.destination)
  .filter((destination) => !existsSync(join(DIST, destination)));

if (broken.length > 0) {
  console.error(
    `vercel.json rewrites point at files missing from ${DIST}/:\n${broken.join("\n")}`,
  );
  process.exit(1);
}
console.log(`Dist check passed: ${rewrites.length} rewrite targets exist.`);

// Ten landing pages plus the two homes (EN and PT). A page that stops being emitted would otherwise pass every check.
const pages = [...files(DIST)].filter((path) => path.endsWith(".html")).length;
if (pages !== 12) {
  console.error(`Expected 12 HTML pages in ${DIST}/, found ${pages}.`);
  process.exit(1);
}
console.log(`Dist check passed: ${pages} HTML pages.`);

// Astro turns a short <script> or <style> in a .astro file into inline code that the CSP only
// blocks in production. Fail here instead, on the HTML Astro emitted (all 12 pages).
const inline = spawnSync(process.execPath, ["scripts/check-inline.mjs", DIST], {
  stdio: "inherit",
});
if (inline.status !== 0) process.exit(inline.status ?? 1);

// The MIT licence of @vercel/analytics (bundled into the client script) requires its notice to ship
// with the build. Vite only emits it when vite.build.license is set in astro/astro.config.mjs.
const LICENSES = join(DIST, "licenses.md");
const licenses = existsSync(LICENSES) ? readFileSync(LICENSES, "utf8") : "";
const missing = ["@vercel/analytics", "Permission is hereby granted"].filter(
  (needle) => !licenses.includes(needle),
);
if (missing.length > 0) {
  console.error(
    `${LICENSES} is missing or incomplete (lacks: ${missing.join(", ")}). Set vite.build.license in astro/astro.config.mjs.`,
  );
  process.exit(1);
}
console.log(`Dist check passed: ${LICENSES} carries the third-party licences.`);
