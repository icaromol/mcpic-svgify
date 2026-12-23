// Fidelity ruler: renders an SVG in Chromium at the raster size the engine saw and compares it
// to Intake.rgba8() with CIEDE2000. Exports deltaE00(), renderSvg() and compare().
// Self-test: node docs/engineering/data/regua-de-fidelidade.mjs --self-test
import { chromium } from "@playwright/test";

const D = Math.PI / 180;

function srgbToLab(r, g, b) {
  const lin = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const X = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
  const Y = R * 0.2126729 + G * 0.7151522 + B * 0.072175;
  const Z = (R * 0.0193339 + G * 0.119192 + B * 0.9503041) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const fx = f(X);
  const fy = f(Y);
  const fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE00(l1, a1, b1, l2, a2, b2) {
  const c1 = Math.hypot(a1, b1);
  const c2 = Math.hypot(a2, b2);
  const cm = (c1 + c2) / 2;
  const g = 0.5 * (1 - Math.sqrt(cm ** 7 / (cm ** 7 + 25 ** 7)));
  const ap1 = (1 + g) * a1;
  const ap2 = (1 + g) * a2;
  const cp1 = Math.hypot(ap1, b1);
  const cp2 = Math.hypot(ap2, b2);
  let hp1 = Math.atan2(b1, ap1) / D;
  let hp2 = Math.atan2(b2, ap2) / D;
  if (hp1 < 0) hp1 += 360;
  if (hp2 < 0) hp2 += 360;
  const dL = l2 - l1;
  const dC = cp2 - cp1;
  let dh = 0;
  if (cp1 * cp2 !== 0) {
    dh = hp2 - hp1;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
  }
  const dH = 2 * Math.sqrt(cp1 * cp2) * Math.sin((dh * D) / 2);
  const lm = (l1 + l2) / 2;
  const cpm = (cp1 + cp2) / 2;
  let hm = hp1 + hp2;
  if (cp1 * cp2 === 0) hm = hp1 + hp2;
  else if (Math.abs(hp1 - hp2) <= 180) hm = (hp1 + hp2) / 2;
  else hm = (hp1 + hp2 + (hp1 + hp2 < 360 ? 360 : -360)) / 2;
  const T =
    1 -
    0.17 * Math.cos((hm - 30) * D) +
    0.24 * Math.cos(2 * hm * D) +
    0.32 * Math.cos((3 * hm + 6) * D) -
    0.2 * Math.cos((4 * hm - 63) * D);
  const dTheta = 30 * Math.exp(-(((hm - 275) / 25) ** 2));
  const rc = 2 * Math.sqrt(cpm ** 7 / (cpm ** 7 + 25 ** 7));
  const sl = 1 + (0.015 * (lm - 50) ** 2) / Math.sqrt(20 + (lm - 50) ** 2);
  const sc = 1 + 0.045 * cpm;
  const sh = 1 + 0.015 * cpm * T;
  const rt = -Math.sin(2 * dTheta * D) * rc;
  return Math.sqrt(
    (dL / sl) ** 2 +
      (dC / sc) ** 2 +
      (dH / sh) ** 2 +
      rt * (dC / sc) * (dH / sh),
  );
}

let browser;
let page;
export async function openRuler() {
  browser = await chromium.launch();
  page = await browser.newPage({ deviceScaleFactor: 1 });
}
export async function closeRuler() {
  await browser?.close();
}

export async function renderSvg(svg, width, height) {
  const b64 = await page.evaluate(
    async ([s, W, H]) => {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#fff";
      x.fillRect(0, 0, W, H);
      x.drawImage(img, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data;
      let bin = "";
      for (let i = 0; i < d.length; i += 0x8000)
        bin += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000));
      return btoa(bin);
    },
    [svg, width, height],
  );
  return Buffer.from(b64, "base64");
}

// reference: RGBA8 from Intake.rgba8(); transparent pixels are composited on white to match the render.
export function compare(reference, rendered, width, height) {
  const n = width * height;
  const values = new Float32Array(n);
  const cache = new Map();
  const lab = (r, g, b) => {
    const k = (r << 16) | (g << 8) | b;
    let v = cache.get(k);
    if (!v) {
      v = srgbToLab(r, g, b);
      cache.set(k, v);
    }
    return v;
  };
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const a = reference[o + 3] / 255;
    const rr = Math.round(reference[o] * a + 255 * (1 - a));
    const rg = Math.round(reference[o + 1] * a + 255 * (1 - a));
    const rb = Math.round(reference[o + 2] * a + 255 * (1 - a));
    const p = lab(rr, rg, rb);
    const q = lab(rendered[o], rendered[o + 1], rendered[o + 2]);
    const e = deltaE00(p[0], p[1], p[2], q[0], q[1], q[2]);
    values[i] = e;
    sum += e;
  }
  const sorted = Float32Array.from(values).sort();
  return {
    mean: sum / n,
    p95: sorted[Math.floor(n * 0.95)],
    max: sorted[n - 1],
    over5: values.filter((v) => v > 5).length / n,
  };
}

if (process.argv.includes("--self-test")) {
  // Published CIEDE2000 reference pairs (Sharma, Wu, Dalal 2005, table 1).
  const pairs = [
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
    [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[50, 2.5, 0], [61, -5, 29], 22.8977],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
  ];
  let bad = 0;
  for (const [a, b, want] of pairs) {
    const got = deltaE00(...a, ...b);
    const ok = Math.abs(got - want) < 0.001;
    if (!ok) bad++;
    console.log(ok ? "ok  " : "FAIL", got.toFixed(4), "esperado", want);
  }
  await openRuler();
  const W = 64;
  const H = 64;
  const ref = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const inside = i % W >= 16 && i % W < 48 && Math.floor(i / W) >= 16 && Math.floor(i / W) < 48;
    const c = inside ? [200, 30, 30] : [255, 255, 255];
    ref.set([...c, 255], i * 4);
  }
  const mk = (fill, x0, x1) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/><rect x="${x0}" y="${x0}" width="${x1 - x0}" height="${x1 - x0}" fill="${fill}"/></svg>`;
  const igual = compare(ref, await renderSvg(mk("#c81e1e", 16, 48), W, H), W, H);
  const errado = compare(ref, await renderSvg(mk("#1e1ec8", 16, 48), W, H), W, H);
  const deslocado = compare(ref, await renderSvg(mk("#c81e1e", 20, 52), W, H), W, H);
  console.log("identico  :", igual.mean.toFixed(4), "(esperado ~0)");
  console.log("cor errada:", errado.mean.toFixed(2), "(esperado alto)");
  console.log("deslocado :", deslocado.mean.toFixed(2), "(esperado entre os dois)");
  if (igual.mean > 0.5) bad++;
  if (errado.mean < 10) bad++;
  if (!(deslocado.mean > igual.mean && deslocado.mean < errado.mean)) bad++;
  await closeRuler();
  console.log(bad === 0 ? "REGUA OK" : `REGUA FALHOU (${bad})`);
  process.exit(bad === 0 ? 0 : 1);
}
