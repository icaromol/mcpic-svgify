// svgmin tolerance sweep with dE00 on the 31 original logos plus the 100 extra ones.
// Run from the repo root: node docs/engineering/data/svgmin-fidelidade.mjs [--only=nome1,nome2]
// Reference for dE00 is Intake.rgba8() (what the engine traced), so the number isolates what
// svgmin changes. On the gabarito set, dE_origem compares the same render with the source SVG
// rasterised at 512 px, a second reference that includes the trace's own error.
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { initSync, prepare, structure_json, svgmin } from "../../../src/vendor/inkvec/inkvec_wasm.js";
import { closeRuler, compare, openRuler, renderSvg } from "./regua-de-fidelidade.mjs";

const root = new URL("../../../", import.meta.url);
const fromRoot = (p) => fileURLToPath(new URL(p, root));
const { values } = parseArgs({ options: { only: { type: "string" }, out: { type: "string" }, mode: { type: "string", default: "quality" } } });
const OUT = values.out ?? fromRoot("docs/engineering/data/svgmin-fidelidade.csv");
const JUDGE = 1024;
const CORNER_DEGREES = 30;
const PASSES = [
  { name: "sem svgmin" },
  { name: "lossless", lossless: true, tolerance: 0.5 },
  { name: "tol=0.25", lossless: false, tolerance: 0.25 },
  { name: "tol=0.5", lossless: false, tolerance: 0.5 },
  { name: "tol=1", lossless: false, tolerance: 1 },
];

initSync({ module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")) });

const manifest = JSON.parse(readFileSync(fromRoot(".ralph-input/logos-extra/manifest.json"), "utf8"));
const items = [
  ...readdirSync(fromRoot(".ralph-input/logos")).sort().map((n) => ({ id: `orig/${n}`, file: `.ralph-input/logos/${n}`, faixa: "original" })),
  ...manifest.map((m) => ({ id: m.arquivo, file: `.ralph-input/logos-extra/${m.arquivo}`, faixa: m.faixa })),
];
const only = values.only?.split(",");
const logos = only ? items.filter((i) => only.some((o) => i.id.includes(o))) : items;

const header = "logo,faixa,modo,passo,nos,cubicas,bytes,de_medio,de_p95,de_acima5,de_origem,erro";
writeFileSync(OUT, `${header}\n`);
await openRuler();
let done = 0;
for (const logo of logos) {
  const bytes = readFileSync(fromRoot(logo.file));
  let intake;
  try {
    intake = prepare(bytes, JSON.stringify({ mode: values.mode, max_dim: 1024 }));
    const ref = intake.rgba8();
    const w = intake.width;
    const h = intake.height;
    const traced = intake.trace();
    let source;
    if (logo.faixa === "gabarito-svg") {
      const m = manifest.find((x) => x.arquivo === logo.id);
      const sv = readFileSync(fromRoot(`.ralph-input/logos-extra/${m.gabarito}`), "utf8");
      source = await renderSvg(sv, w, h);
    }
    for (const pass of PASSES) {
      let svg = traced;
      if (pass.lossless !== undefined) {
        svg = svgmin(traced, pass.lossless, pass.tolerance, JUDGE, CORNER_DEGREES, -1, true).svg;
      }
      const s = JSON.parse(structure_json(svg));
      const png = await renderSvg(svg, w, h);
      const e = compare(ref, png, w, h);
      const eo = source ? compare(source, png, w, h).mean.toFixed(3) : "";
      appendFileSync(OUT, `${[logo.id, logo.faixa, values.mode, pass.name, s.nodes, s.cubics, Buffer.byteLength(svg), e.mean.toFixed(3), e.p95.toFixed(2), (e.over5 * 100).toFixed(2), eo, ""].join(",")}\n`);
    }
  } catch (err) {
    appendFileSync(OUT, `${[logo.id, logo.faixa, values.mode, "ERRO", "", "", "", "", "", "", "", String(err.message ?? err).replace(/[,\n]/g, " ").slice(0, 80)].join(",")}\n`);
  } finally {
    intake?.free();
  }
  done++;
  if (done % 20 === 0) console.log(`${done}/${logos.length}`);
}
await closeRuler();
console.log(`feito: ${done}/${logos.length} -> ${OUT}`);
