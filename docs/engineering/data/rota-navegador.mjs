// Route check: the number the page shows (canvas pixels route) vs the bytes route (CLI/MCP) for the same file.
// Needs `pnpm build` first. Run from the repo root: node docs/engineering/data/rota-navegador.mjs
import { spawn } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { initSync, prepare, structure_json } from "../../../src/vendor/inkvec/inkvec_wasm.js";

const root = new URL("../../../", import.meta.url);
const fromRoot = (p) => fileURLToPath(new URL(p, root));
initSync({ module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")) });

const PORT = 4179;
const server = spawn("pnpm", ["exec", "vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: fromRoot("."), stdio: "ignore" });
await new Promise((r) => setTimeout(r, 4000));

const manifest = JSON.parse(readFileSync(fromRoot(".ralph-input/logos-extra/manifest.json"), "utf8"));
const items = [
  ...readdirSync(fromRoot(".ralph-input/logos")).sort().map((n) => ({ id: `orig/${n}`, file: `.ralph-input/logos/${n}`, faixa: "original" })),
  ...manifest.map((m) => ({ id: m.arquivo, file: `.ralph-input/logos-extra/${m.arquivo}`, faixa: m.faixa })),
];
mkdirSync(fromRoot(".ralph-input/logos-extra/_pagina"), { recursive: true });

const OUT = fromRoot("docs/engineering/data/rota-navegador.csv");
writeFileSync(OUT, "logo,faixa,nos_pagina,nos_bytes,diferenca,ms_pagina,erro\n");
const browser = await chromium.launch();
let n = 0;
for (const it of items) {
  const page = await browser.newPage();
  let row;
  try {
    await page.goto(`http://localhost:${PORT}/`);
    await page.setInputFiles("#file", fromRoot(it.file));
    await page.locator("#result").waitFor({ state: "visible", timeout: 90000 });
    const text = await page.locator("#details").innerText();
    const m = text.match(/([\d,.]+)\s+nodes.*?([\d.]+)\s*s\b/s);
    const pageNodes = Number(m[1].replace(/[,.]/g, ""));
    const ms = Math.round(Number(m[2]) * 1000);
    let bytesNodes = "";
    try {
      const intake = prepare(readFileSync(fromRoot(it.file)), JSON.stringify({ mode: "quality", max_dim: 1024 }));
      bytesNodes = JSON.parse(structure_json(intake.trace())).nodes;
      intake.free();
    } catch (e) {
      bytesNodes = "";
    }
    row = [it.id, it.faixa, pageNodes, bytesNodes, bytesNodes === "" ? "" : pageNodes - bytesNodes, ms, ""];
  } catch (e) {
    row = [it.id, it.faixa, "", "", "", "", String(e.message).replace(/[,\n]/g, " ").slice(0, 60)];
  }
  writeFileSync(OUT, `${row.join(",")}\n`, { flag: "a" });
  await page.close();
  if (++n % 20 === 0) console.log(`${n}/${items.length}`);
}
await browser.close();
server.kill();
console.log(`feito ${n}/${items.length}`);
