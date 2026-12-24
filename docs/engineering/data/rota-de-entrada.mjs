// Traces each logo twice with the same options: once from the file bytes (trace(), the route of
// scripts/measure-nodes.mjs and src/mcp/tools.ts) and once from the decoded pixels
// (trace_rgba_json(), the route of src/trace-worker.ts). The pixels are the engine's own decode
// (prepare(...).rgba8()), so the browser decoder and the canvas resampler are out of the picture.
// Run from the repo root: node docs/engineering/data/rota-de-entrada.mjs
// Options: { mode: "quality", max_dim: 1024 } on both routes. Metric: structure_json().nodes.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  initSync,
  prepare,
  structure_json,
  trace,
  trace_rgba_json,
} from "../../../src/vendor/inkvec/inkvec_wasm.js";

const root = new URL("../../../", import.meta.url);
const fromRoot = (path) => fileURLToPath(new URL(path, root));

const LOGOS = [
  "1600w-vLmFaM96lHk.jpg",
  "Arcos-dourados-do-macdonalds.jpeg",
  "Exemplo-de-Logotipo-5.jpg",
  "Pepsi-Emblema.jpg",
  "adidas-2.jpg",
  "fox-creative-brand-logo-idea-vector.jpg",
  "image20_d44dab16-bef6-4cbe-96bf-bbb656638ba3.jpg",
  "images.jpg",
  "imagescompany.jpg",
  "imagesstarbucks.jpg",
  "istockphoto-2061286221-612x612.jpg",
  "logotipo-legal-do-mascote-do-velho_1051-3351.jpg",
  "morgan.jpg",
  "vetor-de-gradiente-de-logotipo-colorido-de-passaro_343694-1365.jpg",
  "google.webp",
  "f4f4bc5f-904a-4b61-972f-c403bc060679.faa49ab5e1fff880.webp",
  "chanel-logotipo.png",
  "nike.png",
];
const OPTIONS = JSON.stringify({ mode: "quality", max_dim: 1024 });

initSync({
  module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")),
});

const nodes = (svg) => JSON.parse(structure_json(svg)).nodes;

const lines = ["logo,largura,altura,nos_bytes,nos_pixels"];
for (const logo of LOGOS) {
  const bytes = readFileSync(fromRoot(`.ralph-input/logos/${logo}`));
  const intake = prepare(bytes, JSON.stringify({ max_dim: 0 }));
  const width = intake.width;
  const height = intake.height;
  const pixels = intake.rgba8();
  intake.free();
  const row = [
    logo,
    width,
    height,
    nodes(trace(bytes, OPTIONS)),
    nodes(trace_rgba_json(pixels, width, height, OPTIONS)),
  ];
  lines.push(row.join(","));
  console.log(row.join(","));
}

writeFileSync(
  fromRoot("docs/engineering/data/rota-de-entrada.csv"),
  `${lines.join("\n")}\n`,
);
