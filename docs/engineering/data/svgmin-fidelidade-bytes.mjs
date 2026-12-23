// svgmin sweep on the route the app uses for JPEG since the bytes route: the file bytes go to the
// WASM (prepare(bytes).trace()). The reference raster is still the browser's decoding, so the absolute
// dE favours the old route; only the dE DIFFERENCE between passes on the same trace is meaningful.
// Run from the repo root: node docs/engineering/data/svgmin-fidelidade-bytes.mjs
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import {
  initSync,
  prepare,
  structure_json,
  svgmin,
} from "../../../src/vendor/inkvec/inkvec_wasm.js";
import {
  closeRuler,
  compare,
  openRuler,
  renderSvg,
} from "./regua-de-fidelidade.mjs";

const root = new URL("../../../", import.meta.url);
const fromRoot = (p) => fileURLToPath(new URL(p, root));
initSync({
  module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")),
});

const { values } = parseArgs({
  options: { skip: { type: "string" }, out: { type: "string" } },
});
const skip = new Set(
  values.skip ? readFileSync(values.skip, "utf8").split("\n") : [],
);

const MAX_DIMENSION = 1024;
const JUDGE = 1024;
const CORNER_DEGREES = 30;
const OPTIONS = JSON.stringify({ mode: "quality", max_dim: MAX_DIMENSION });
const PASSES = [
  { name: "sem svgmin" },
  { name: "lossless", lossless: true, tolerance: 0.5 },
  { name: "tol=0.25", lossless: false, tolerance: 0.25 },
  { name: "tol=0.5", lossless: false, tolerance: 0.5 },
  { name: "tol=1", lossless: false, tolerance: 1 },
];

const manifest = JSON.parse(
  readFileSync(fromRoot(".ralph-input/logos-extra/manifest.json"), "utf8"),
);
const originals = readdirSync(fromRoot(".ralph-input/logos"))
  .sort()
  .map((n) => ({ id: `orig/${n}`, file: `.ralph-input/logos/${n}` }));
const extras = manifest
  .filter((m) => m.faixa === "jpeg-web")
  .map((m) => ({
    id: m.arquivo,
    file: `.ralph-input/logos-extra/${m.arquivo}`,
  }));
const items = [...originals, ...extras].filter(
  (i) => /\.jpe?g$/i.test(i.file) && !skip.has(i.id),
);

const OUT =
  values.out ?? fromRoot("docs/engineering/data/svgmin-fidelidade-bytes.csv");
writeFileSync(
  OUT,
  "logo,passo,nos,cubicas,bytes,de_medio,de_p95,de_acima5,erro\n",
);

const browser = await chromium.launch();
const page = await browser.newPage();
let atual = "(nenhum)";
page.on("crash", () => console.log("PAGE CRASH em", atual));
page.on("close", () => console.log("PAGE CLOSE em", atual));
browser.on("disconnected", () => console.log("BROWSER DISCONNECTED em", atual));
process.on("uncaughtException", (e) => console.log("UNCAUGHT em", atual, String(e.message).slice(0, 120)));
await openRuler();
let done = 0;
for (const it of items) {
  atual = it.id;
  try {
    const b64 = readFileSync(fromRoot(it.file)).toString("base64");
    const decoded = await page.evaluate(
      async ([b64, max]) => {
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bin]));
        const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(bitmap, 0, 0, width, height);
        const data = ctx.getImageData(0, 0, width, height).data;
        bitmap.close();
        let s = "";
        for (let i = 0; i < data.length; i += 0x8000)
          s += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
        return { width, height, b64: btoa(s) };
      },
      [b64, MAX_DIMENSION],
    );
    const { width: w, height: h } = decoded;
    const pixels = new Uint8Array(Buffer.from(decoded.b64, "base64"));
    const intake = prepare(readFileSync(fromRoot(it.file)), OPTIONS);
    const traced = intake.trace();
    intake.free();
    for (const pass of PASSES) {
      const svg =
        pass.lossless === undefined
          ? traced
          : svgmin(
              traced,
              pass.lossless,
              pass.tolerance,
              JUDGE,
              CORNER_DEGREES,
              -1,
              true,
            ).svg;
      const s = JSON.parse(structure_json(svg));
      const rendered = await renderSvg(svg, w, h);
      const e = compare(pixels, rendered, w, h);
      appendFileSync(
        OUT,
        `${[it.id, pass.name, s.nodes, s.cubics, Buffer.byteLength(svg), e.mean.toFixed(3), e.p95.toFixed(2), (e.over5 * 100).toFixed(2), ""].join(",")}\n`,
      );
    }
  } catch (err) {
    appendFileSync(
      OUT,
      `${[it.id, "ERRO", "", "", "", "", "", "", String(err.message ?? err).replace(/[,\n]/g, " ").slice(0, 80)].join(",")}\n`,
    );
  }
  if (++done % 10 === 0) console.log(`${done}/${items.length}`);
}
await closeRuler();
await browser.close();
console.log(`feito: ${done}/${items.length} -> ${OUT}`);
