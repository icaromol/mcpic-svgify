// Traces a few logos with one Inkvec option changed at a time and writes the node count of each.
// Run from the repo root: node docs/engineering/data/opcoes-inkvec.mjs
// Same route as scripts/measure-nodes.mjs (prepare + trace on the file bytes, max_dim 1024,
// metric structure_json().nodes). `residual` is Intake.residual on the same raster: the
// engine's own disagreement inside flat interiors, not dE00 and blind to edges.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  initSync,
  prepare,
  structure_json,
} from "../../../src/vendor/inkvec/inkvec_wasm.js";

const root = new URL("../../../", import.meta.url);
const fromRoot = (path) => fileURLToPath(new URL(path, root));

const LOGOS = [
  "Pepsi-Emblema.jpg",
  "Arcos-dourados-do-macdonalds.jpeg",
  "chanel-logotipo.png",
  "adidas-2.jpg",
  "images.jpg",
  "bb19b75c7489d8dadb8b1b709bb8ee65.png",
  "image20_d44dab16-bef6-4cbe-96bf-bbb656638ba3.jpg",
  "angry-yellow-duck-mascot-logo-on-shield-emblem-free-png.png",
  "imagesstarbucks.jpg",
  "morgan.jpg",
  "logotipo-legal-do-mascote-do-velho_1051-3351.jpg",
];

const VARIANTS = {
  base: {},
  fast: { mode: "fast" },
  balanced: { mode: "balanced" },
  "precision=0.03": { precision: 0.03 },
  "precision=0.3": { precision: 0.3 },
  "precision=1": { precision: 1 },
  "min_area=8": { min_area: 8 },
  "min_area=32": { min_area: 32 },
  "colors=16": { colors: 16 },
  "colors=8": { colors: 8 },
  "merge=0.07": { merge: 0.07 },
  content_units: { content_units: true },
  editability: { editability: true },
  "harmonize=false": { harmonize: false },
  "max_dim=512": { max_dim: 512 },
};

initSync({
  module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")),
});

const lines = ["logo,variante,nos,paths,bytes,tempo_ms,residual"];
for (const logo of LOGOS) {
  const bytes = readFileSync(fromRoot(`.ralph-input/logos/${logo}`));
  for (const [name, change] of Object.entries(VARIANTS)) {
    const options = JSON.stringify({
      mode: "quality",
      max_dim: 1024,
      ...change,
    });
    const started = performance.now();
    const intake = prepare(bytes, options);
    const svg = intake.trace();
    const milliseconds = Math.round(performance.now() - started);
    const residual = intake.residual(svg);
    intake.free();
    const row = [
      logo,
      name,
      JSON.parse(structure_json(svg)).nodes,
      (svg.match(/<path\b/g) || []).length,
      Buffer.byteLength(svg),
      milliseconds,
      residual === undefined ? "" : residual.toFixed(3),
    ];
    lines.push(row.join(","));
    console.log(row.join(","));
  }
}

writeFileSync(
  fromRoot("docs/engineering/data/opcoes-inkvec.csv"),
  `${lines.join("\n")}\n`,
);
