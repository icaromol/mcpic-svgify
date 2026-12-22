// node scripts/check-inline.mjs <dir>: fails when an HTML file under <dir> has inline script or style.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inlineViolations } from "./inline-violations.mjs";

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith(".html")) yield path;
  }
}

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/check-inline.mjs <dir>");
  process.exit(2);
}

let scanned = 0;
const failures = [];
for (const file of htmlFiles(dir)) {
  scanned++;
  for (const violation of inlineViolations(readFileSync(file, "utf8"))) {
    failures.push(`${file}: ${violation}`);
  }
}

if (scanned === 0) {
  console.error(`no HTML files under ${dir}`);
  process.exit(2);
}
if (failures.length > 0) {
  console.error(`Inline code blocked by the CSP:\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(
  `Inline check passed: ${scanned} HTML file(s) under ${dir}, no inline script or style.`,
);
