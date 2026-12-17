// Downscales a few logos to 1024 px with different filters before tracing, to see how much the
// resampler alone moves the node count. Run from the repo root:
// node docs/engineering/data/reamostragem.mjs
// The full-size raster comes from the engine's own decoder (prepare with max_dim 0, rgba8()).
// Every variant is traced with trace_rgba_json({ mode: "quality" }), as src/trace-worker.ts does;
// "motor" is trace() on the file bytes with max_dim 1024, as scripts/measure-nodes.mjs does.
// Metric: structure_json().nodes.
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
  "Pepsi-Emblema.jpg",
  "Arcos-dourados-do-macdonalds.jpeg",
  "chanel-logotipo.png",
  "images.jpg",
  "image20_d44dab16-bef6-4cbe-96bf-bbb656638ba3.jpg",
  "imagesstarbucks.jpg",
];
const MAX = 1024;
const OPTIONS = JSON.stringify({ mode: "quality" });

initSync({
  module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")),
});

function nearest(src, w, h, W, H) {
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const sy = Math.min(h - 1, Math.floor(((y + 0.5) * h) / H));
    for (let x = 0; x < W; x++) {
      const sx = Math.min(w - 1, Math.floor(((x + 0.5) * w) / W));
      const from = (sy * w + sx) * 4;
      out.set(src.subarray(from, from + 4), (y * W + x) * 4);
    }
  }
  return out;
}

function bilinear(src, w, h, W, H) {
  const out = new Uint8Array(W * H * 4);
  const at = (x, y, c) => src[(y * w + x) * 4 + c];
  for (let y = 0; y < H; y++) {
    const fy = Math.max(0, ((y + 0.5) * h) / H - 0.5);
    const y0 = Math.min(h - 1, Math.floor(fy));
    const y1 = Math.min(h - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.max(0, ((x + 0.5) * w) / W - 0.5);
      const x0 = Math.min(w - 1, Math.floor(fx));
      const x1 = Math.min(w - 1, x0 + 1);
      const tx = fx - x0;
      for (let c = 0; c < 4; c++) {
        const top = at(x0, y0, c) * (1 - tx) + at(x1, y0, c) * tx;
        const bottom = at(x0, y1, c) * (1 - tx) + at(x1, y1, c) * tx;
        out[(y * W + x) * 4 + c] = Math.round(top * (1 - ty) + bottom * ty);
      }
    }
  }
  return out;
}

function area(src, w, h, W, H) {
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const ya = (y * h) / H;
    const yb = ((y + 1) * h) / H;
    for (let x = 0; x < W; x++) {
      const xa = (x * w) / W;
      const xb = ((x + 1) * w) / W;
      const sum = [0, 0, 0, 0];
      let weight = 0;
      for (let sy = Math.floor(ya); sy < Math.ceil(yb); sy++) {
        const wy = Math.min(yb, sy + 1) - Math.max(ya, sy);
        for (let sx = Math.floor(xa); sx < Math.ceil(xb); sx++) {
          const wx = Math.min(xb, sx + 1) - Math.max(xa, sx);
          const k = wx * wy;
          for (let c = 0; c < 4; c++) sum[c] += src[(sy * w + sx) * 4 + c] * k;
          weight += k;
        }
      }
      for (let c = 0; c < 4; c++) {
        out[(y * W + x) * 4 + c] = Math.round(sum[c] / weight);
      }
    }
  }
  return out;
}

function blur3(src, W, H) {
  const out = new Uint8Array(src.length);
  const kernel = [1, 2, 1];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        let weight = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.min(H - 1, Math.max(0, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const xx = Math.min(W - 1, Math.max(0, x + dx));
            const k = kernel[dy + 1] * kernel[dx + 1];
            sum += src[(yy * W + xx) * 4 + c] * k;
            weight += k;
          }
        }
        out[(y * W + x) * 4 + c] = Math.round(sum / weight);
      }
    }
  }
  return out;
}

const nodes = (svg) => JSON.parse(structure_json(svg)).nodes;

const lines = ["logo,reamostragem,largura,altura,nos"];
for (const logo of LOGOS) {
  const bytes = readFileSync(fromRoot(`.ralph-input/logos/${logo}`));
  const intake = prepare(bytes, JSON.stringify({ max_dim: 0 }));
  const w = intake.width;
  const h = intake.height;
  const full = intake.rgba8();
  intake.free();
  const scale = Math.min(1, MAX / Math.max(w, h));
  const W = Math.max(1, Math.round(w * scale));
  const H = Math.max(1, Math.round(h * scale));
  const traceRgba = (pixels) => nodes(trace_rgba_json(pixels, W, H, OPTIONS));
  const variants = {
    motor: () =>
      nodes(trace(bytes, JSON.stringify({ mode: "quality", max_dim: MAX }))),
    nearest: () => traceRgba(nearest(full, w, h, W, H)),
    bilinear: () => traceRgba(bilinear(full, w, h, W, H)),
    area: () => traceRgba(area(full, w, h, W, H)),
    "area+blur3": () => traceRgba(blur3(area(full, w, h, W, H), W, H)),
  };
  for (const [name, run] of Object.entries(variants)) {
    const row = [logo, name, W, H, run()];
    lines.push(row.join(","));
    console.log(row.join(","));
  }
}

writeFileSync(
  fromRoot("docs/engineering/data/reamostragem.csv"),
  `${lines.join("\n")}\n`,
);
