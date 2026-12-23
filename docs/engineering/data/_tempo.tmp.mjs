import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { initSync, prepare, svgmin, trace_rgba_json } from "../../../src/vendor/inkvec/inkvec_wasm.js";

const root = new URL("../../../", import.meta.url);
const fromRoot = (p) => fileURLToPath(new URL(p, root));
initSync({ module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")) });

const alvos = [
  ["rosette (fixture)", "e2e/fixtures/rosette.png"],
  ["Pepsi (16 nos)", ".ralph-input/logos/Pepsi-Emblema.jpg"],
  ["chanel (36 nos)", ".ralph-input/logos/chanel-logotipo.png"],
  ["images.jpg (149 nos)", ".ralph-input/logos/images.jpg"],
  ["Starbucks (1729 nos)", ".ralph-input/logos/imagesstarbucks.jpg"],
  ["mascote (4703 nos)", ".ralph-input/logos/logotipo-legal-do-mascote-do-velho_1051-3351.jpg"],
  ["lld/breezecourier (7997)", ".ralph-input/logos-extra/lld/breezecourier.png"],
];
const REPS = 7;
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

console.log("alvo".padEnd(26), "traco ms".padStart(9), "svgmin ms".padStart(10), "acrescimo".padStart(10));
for (const [nome, rel] of alvos) {
  const intake = prepare(readFileSync(fromRoot(rel)), JSON.stringify({ mode: "quality", max_dim: 1024 }));
  const px = intake.rgba8();
  const w = intake.width;
  const h = intake.height;
  intake.free();
  trace_rgba_json(px, w, h, JSON.stringify({ mode: "quality" }));
  const tt = [];
  const tm = [];
  for (let i = 0; i < REPS; i++) {
    let t = performance.now();
    const svg = trace_rgba_json(px, w, h, JSON.stringify({ mode: "quality" }));
    tt.push(performance.now() - t);
    t = performance.now();
    svgmin(svg, false, 0.5, 1024, 30, -1, true);
    tm.push(performance.now() - t);
  }
  const a = med(tt);
  const b = med(tm);
  console.log(nome.padEnd(26), a.toFixed(0).padStart(9), b.toFixed(0).padStart(10), `+${((100 * b) / a).toFixed(0)}%`.padStart(10));
}
