// Runs Inkvec's svgmin over finished traces and records whether it removes nodes or only bytes.
// Run from the repo root: node docs/engineering/data/svgmin-nos.mjs
// Trace: mode quality or fast, max_dim 1024, as in scripts/measure-nodes.mjs. svgmin is called
// with judge 1024 px, corner_degrees 30, decimals derived from the tolerance (-1) and
// document rewriting on. `residual` is Intake.residual against the traced raster: the engine's
// own disagreement inside flat interiors, not dE00 and blind to edges.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  initSync,
  prepare,
  structure_json,
  svgmin,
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

const JUDGE = 1024;
const CORNER_DEGREES = 30;
const PASSES = [
  { name: "sem svgmin" },
  { name: "lossless", lossless: true, tolerance: 0.5 },
  { name: "tol=0.25", lossless: false, tolerance: 0.25 },
  { name: "tol=0.5", lossless: false, tolerance: 0.5 },
  { name: "tol=1", lossless: false, tolerance: 1 },
];

initSync({
  module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")),
});

const lines = ["logo,modo,passo,nos,cubicas,bytes,segmentos,residual"];
for (const logo of LOGOS) {
  const bytes = readFileSync(fromRoot(`.ralph-input/logos/${logo}`));
  for (const mode of ["quality", "fast"]) {
    const intake = prepare(bytes, JSON.stringify({ mode, max_dim: 1024 }));
    const traced = intake.trace();
    for (const pass of PASSES) {
      let svg = traced;
      let segments = "";
      if (pass.lossless !== undefined) {
        const result = svgmin(
          traced,
          pass.lossless,
          pass.tolerance,
          JUDGE,
          CORNER_DEGREES,
          -1,
          true,
        );
        svg = result.svg;
        const { segmentsBefore, segmentsAfter } = result.report;
        segments = `${segmentsBefore}>${segmentsAfter}`;
      }
      const structure = JSON.parse(structure_json(svg));
      const residual = intake.residual(svg);
      const row = [
        logo,
        mode,
        pass.name,
        structure.nodes,
        structure.cubics,
        Buffer.byteLength(svg),
        segments,
        residual === undefined ? "" : residual.toFixed(3),
      ];
      lines.push(row.join(","));
      console.log(row.join(","));
    }
    intake.free();
  }
}

writeFileSync(
  fromRoot("docs/engineering/data/svgmin-nos.csv"),
  `${lines.join("\n")}\n`,
);
