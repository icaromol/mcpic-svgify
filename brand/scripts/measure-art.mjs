// Trace each sample through the real page, record what it shows, and render the
// landing images: the result panel of each sample and a small original|SVG pair.
// Needs `pnpm build && pnpm preview --port 4173` running.
// Then: python3 brand/art/to-webp.py writes the webp files into public/.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://localhost:4173";
// A page in another language gives result screenshots in that language:
// BASE=http://localhost:4173/pages/converta-logo-pra-svg/ SUFFIX=-pt
const suffix = process.env.SUFFIX ?? "";
const dir = fileURLToPath(new URL("../art/", import.meta.url));
mkdirSync(`${dir}out`, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: "light",
});
const measures = {};
for (const file of readdirSync(`${dir}src`)
  .filter((f) => f.endsWith(".png"))
  .sort()) {
  const name = file.replace(".png", "");
  await page.goto(base);
  await page.setInputFiles("#file", `${dir}src/${file}`);
  await page
    .locator("#details")
    .filter({ hasText: /nodes|nós/ })
    .waitFor({ timeout: 180000 });
  const details = ((await page.locator("#details").textContent()) ?? "").trim();
  const warning = await page.locator("#complexity").isVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#download").click(),
  ]);
  const svg = readFileSync(await download.path(), "utf8");
  writeFileSync(`${dir}out/${name}.svg`, svg);
  await page
    .locator("#result")
    .screenshot({ path: `${dir}out/${name}-result${suffix}.png` });
  measures[name] = { details, warning, svgBytes: svg.length };
  console.log(name, JSON.stringify(measures[name]));
}
writeFileSync(
  `${dir}out/measures${suffix}.json`,
  `${JSON.stringify(measures, null, 2)}\n`,
);

const card = await browser.newPage({
  viewport: { width: 480, height: 270 },
  deviceScaleFactor: 2,
});
for (const name of ["logo", "icon", "scene"]) {
  const png = readFileSync(`${dir}src/${name}.png`).toString("base64");
  const svg = readFileSync(`${dir}out/${name}.svg`).toString("base64");
  await card.setContent(
    `<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;height:270px">
      <div style="display:grid;place-items:center;background:#eceef2"><img src="data:image/png;base64,${png}" style="width:200px;height:auto;display:block"></div>
      <div style="display:grid;place-items:center;background:#fff"><img src="data:image/svg+xml;base64,${svg}" style="width:200px;height:auto;display:block"></div>
    </body>`,
  );
  await card.screenshot({ path: `${dir}out/case-${name}.png` });
}
await browser.close();
