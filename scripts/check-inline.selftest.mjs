// Proves the inline check can fail: runs the real CLI on pages that must be rejected and on
// one that must pass. A check that was never seen failing proves nothing.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const page = (head) =>
  `<!doctype html><html lang="en"><head>${head}</head><body></body></html>`;

const cases = [
  [
    "passes: external script, stylesheet and JSON-LD",
    0,
    page(
      '<script src="/a.js"></script><link rel="stylesheet" href="/a.css"><script type="application/ld+json">{}</script>',
    ),
  ],
  [
    "fails: inline script and style",
    1,
    page("<script>x=1</script><style>a{}</style>"),
  ],
  [
    "fails: inline module script",
    1,
    page('<script type="module">x=1</script>'),
  ],
  [
    "fails: style with media attribute",
    1,
    page('<style media="print">a{}</style>'),
  ],
];

const root = mkdtempSync(join(tmpdir(), "check-inline-"));
let wrong = 0;
try {
  for (const [name, expected, html] of cases) {
    const dir = join(root, String(wrong) + name.length + expected);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), html);
    const { status } = spawnSync(
      process.execPath,
      ["scripts/check-inline.mjs", dir],
      { stdio: "ignore" },
    );
    const ok = status === expected;
    if (!ok) wrong++;
    console.log(
      `${ok ? "ok  " : "FAIL"} ${name} (rc=${status}, expected ${expected})`,
    );
  }
  const { status } = spawnSync(process.execPath, ["scripts/check-inline.mjs"], {
    stdio: "ignore",
  });
  const ok = status === 2;
  if (!ok) wrong++;
  console.log(
    `${ok ? "ok  " : "FAIL"} without a directory (rc=${status}, expected 2)`,
  );
} finally {
  rmSync(root, { force: true, recursive: true });
}
process.exit(wrong ? 1 : 0);
