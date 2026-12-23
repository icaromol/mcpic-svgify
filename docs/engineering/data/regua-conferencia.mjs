// Cross-check of the fidelity ruler on real logos: traces with Inkvec, renders in Chromium, reports dE00.
// Run from the repo root: node docs/engineering/data/regua-conferencia.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { initSync, prepare, structure_json } from "../../../src/vendor/inkvec/inkvec_wasm.js";
import { closeRuler, compare, openRuler, renderSvg } from "./regua-de-fidelidade.mjs";

const root = new URL("../../../", import.meta.url);
const fromRoot = (p) => fileURLToPath(new URL(p, root));
initSync({ module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")) });

const LOGOS = [
  "Pepsi-Emblema.jpg",
  "Arcos-dourados-do-macdonalds.jpeg",
  "chanel-logotipo.png",
  "images.jpg",
  "imagesstarbucks.jpg",
];

await openRuler();
for (const logo of LOGOS) {
  const bytes = readFileSync(fromRoot(`.ralph-input/logos/${logo}`));
  for (const mode of ["quality", "fast"]) {
    const intake = prepare(bytes, JSON.stringify({ mode, max_dim: 1024 }));
    const ref = intake.rgba8();
    const w = intake.width;
    const h = intake.height;
    const svg = intake.trace();
    const nodes = JSON.parse(structure_json(svg)).nodes;
    const t0 = performance.now();
    const png = await renderSvg(svg, w, h);
    const e = compare(ref, png, w, h);
    console.log(
      [logo.slice(0, 22).padEnd(22), mode.padEnd(7), `${w}x${h}`.padEnd(9), `nos=${String(nodes).padStart(5)}`,
       `dE_medio=${e.mean.toFixed(2)}`, `p95=${e.p95.toFixed(1)}`, `>5=${(e.over5 * 100).toFixed(1)}%`,
       `${Math.round(performance.now() - t0)}ms`].join(" | "),
    );
    intake.free();
  }
}
await closeRuler();
