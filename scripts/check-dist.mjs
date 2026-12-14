// Fails when the production build contains third-party analytics or tracking code.
// Same-origin Vercel Web Analytics (/_vercel/insights) is allowed on purpose.
// This keeps an unexpected dependency from adding a tracker silently.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIST = "dist";

const FORBIDDEN = [
  "google-analytics",
  "googletagmanager",
  "googlesyndication",
  "doubleclick",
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

// Vite emits nested inputs at pages/<name>/index.html, so a rewrite pointing at
// a path that does not exist only breaks in production, not in the build.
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
