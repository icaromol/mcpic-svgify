// Entrada JPEG: pixels do decoder do Chromium (rota da pagina) vs bytes ao WASM (rota CLI/MCP).
// Nao toca em src/. Roda o mesmo .wasm dentro do Node; so a DECODIFICACAO vem do Chromium.
// Arbitro do dE: o JPEG decodificado pelo Chromium na RESOLUCAO CHEIA, reduzido para a mesma
// geometria por area (media de caixa), igual para as duas rotas.
// Uso: node entrada-jpeg.mjs [--only=trecho,trecho] [--out=arquivo.csv]
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import { initSync, prepare, structure_json, trace_rgba_json } from "../../../src/vendor/inkvec/inkvec_wasm.js";
import { closeRuler, compare, openRuler, renderSvg } from "./regua-de-fidelidade.mjs";

const root = new URL("../../../", import.meta.url);
const fromRoot = (p) => fileURLToPath(new URL(p, root));
initSync({ module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")) });
const { values } = parseArgs({ options: { only: { type: "string" }, out: { type: "string" }, skip: { type: "string" } } });
const OUT = values.out ?? fromRoot("docs/engineering/data/entrada-jpeg.csv");
const MAX = 1024;
const OPTS = JSON.stringify({ mode: "quality" });
const OPTS_BYTES = JSON.stringify({ mode: "quality", max_dim: MAX });

const manifest = JSON.parse(readFileSync(fromRoot(".ralph-input/logos-extra/manifest.json"), "utf8"));
const todos = [
  ...readdirSync(fromRoot(".ralph-input/logos")).sort().map((n) => ({ id: `orig/${n}`, file: `.ralph-input/logos/${n}` })),
  ...manifest.filter((m) => m.faixa === "jpeg-web").map((m) => ({ id: m.arquivo, file: `.ralph-input/logos-extra/${m.arquivo}` })),
].filter((i) => /\.jpe?g$/i.test(i.file));
const skip = new Set(values.skip ? readFileSync(values.skip, "utf8").split("\n") : []);
const only = values.only?.split(",");
const itens = todos.filter((i) => !skip.has(i.id) && (!only || only.some((o) => i.id.includes(o))));

writeFileSync(OUT, "logo,rota,w,h,nos,traco_ms,de_vs_arbitro,de_p95,erro\n");
const browser = await chromium.launch();
const page = await browser.newPage();
await openRuler();

async function decodificarNoChromium(b64, max) {
  return page.evaluate(
    async ([b64, max]) => {
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bm = await createImageBitmap(new Blob([bin]));
      const full = new OffscreenCanvas(bm.width, bm.height);
      const fx = full.getContext("2d", { willReadFrequently: true });
      fx.drawImage(bm, 0, 0);
      const fd = fx.getImageData(0, 0, bm.width, bm.height).data;
      const scale = Math.min(1, max / Math.max(bm.width, bm.height));
      const w = Math.max(1, Math.round(bm.width * scale));
      const h = Math.max(1, Math.round(bm.height * scale));
      const c = new OffscreenCanvas(w, h);
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(bm, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data;
      const enc = (u8) => {
        let s = "";
        for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return btoa(s);
      };
      const bw = bm.width;
      const bh = bm.height;
      bm.close();
      return { w, h, bw, bh, pagina: enc(d), cheio: enc(fd) };
    },
    [b64, max],
  );
}

function reduzirPorArea(src, sw, sh, dw, dh) {
  const out = new Uint8Array(dw * dh * 4);
  for (let y = 0; y < dh; y++) {
    const y0 = Math.floor((y * sh) / dh);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * sh) / dh));
    for (let x = 0; x < dw; x++) {
      const x0 = Math.floor((x * sw) / dw);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * sw) / dw));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          const o = (yy * sw + xx) * 4;
          r += src[o]; g += src[o + 1]; b += src[o + 2]; a += src[o + 3]; n++;
        }
      const o2 = (y * dw + x) * 4;
      out[o2] = r / n; out[o2 + 1] = g / n; out[o2 + 2] = b / n; out[o2 + 3] = a / n;
    }
  }
  return out;
}

let feitos = 0;
for (const it of itens) {
  try {
    const bytes = readFileSync(fromRoot(it.file));
    const dec = await decodificarNoChromium(bytes.toString("base64"), MAX);
    const { w, h } = dec;
    const pxPagina = new Uint8Array(Buffer.from(dec.pagina, "base64"));
    const cheio = new Uint8Array(Buffer.from(dec.cheio, "base64"));
    const arbitro = dec.bw === w && dec.bh === h ? cheio : reduzirPorArea(cheio, dec.bw, dec.bh, w, h);

    const rotas = [];
    {
      const t = performance.now();
      const svg = trace_rgba_json(pxPagina, w, h, OPTS);
      rotas.push(["pagina(pixels do Chromium)", w, h, svg, performance.now() - t]);
    }
    {
      const t = performance.now();
      const intake = prepare(bytes, OPTS_BYTES);
      const bw = intake.width;
      const bh = intake.height;
      const svg = intake.trace();
      intake.free();
      rotas.push(["bytes(decoder do WASM)", bw, bh, svg, performance.now() - t]);
    }
    for (const [rota, rw, rh, svg, ms] of rotas) {
      const nos = JSON.parse(structure_json(svg)).nodes;
      const png = await renderSvg(svg, w, h);
      const e = compare(arbitro, png, w, h);
      appendFileSync(OUT, `${[it.id, rota, rw, rh, nos, Math.round(ms), e.mean.toFixed(3), e.p95.toFixed(2), ""].join(",")}\n`);
    }
  } catch (err) {
    appendFileSync(OUT, `${[it.id, "ERRO", "", "", "", "", "", "", String(err.message ?? err).replace(/[,\n]/g, " ").slice(0, 80)].join(",")}\n`);
  }
  if (++feitos % 10 === 0) console.log(`${feitos}/${itens.length}`);
}
await closeRuler();
await browser.close();
console.log(`feito ${feitos}/${itens.length} -> ${OUT}`);
