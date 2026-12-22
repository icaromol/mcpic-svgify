import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { pageHeaders } from "./src/security-headers.ts";

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// `vite preview` knows nothing about vercel.json, so /png-to-svg would fall back to the
// home page and every e2e test on a landing page would silently test the home page.
// Apply the same rewrites here so the preview serves what production serves.
const rewrites: { source: string; destination: string }[] = JSON.parse(
  readFileSync(new URL("./vercel.json", import.meta.url), "utf8"),
).rewrites;

const vercelRewrites = (): Plugin => ({
  name: "vercel-rewrites",
  configurePreviewServer(server) {
    server.middlewares.use((request, _response, next) => {
      const [path = "", query] = (request.url ?? "").split("?");
      const clean = path.length > 1 ? path.replace(/\/$/, "") : path;
      const hit = rewrites.find((rule) => rule.source === clean);
      if (hit) {
        request.url = query ? `${hit.destination}?${query}` : hit.destination;
      }
      next();
    });
  },
});

export default defineConfig({
  plugins: [vercelRewrites()],
  // Playwright runs against `vite preview`, so e2e tests run under the real CSP.
  preview: { headers: { ...pageHeaders } },
  build: {
    license: { fileName: "licenses.md" },
    rollupOptions: {
      input: {
        index: page("index.html"),
        "png-to-svg": page("pages/png-to-svg/index.html"),
        "vectorize-logo": page("pages/vectorize-logo/index.html"),
        "privacy-check": page("pages/privacy-check/index.html"),
        "svg-converter": page("pages/svg-converter/index.html"),
        "image-to-svg": page("pages/image-to-svg/index.html"),
        "vs-pngtosvg": page("pages/vs/pngtosvg/index.html"),
        "converta-logo-pra-svg": page("pages/converta-logo-pra-svg/index.html"),
        "verificar-privacidade": page("pages/verificar-privacidade/index.html"),
        "converter-png-para-svg": page(
          "pages/converter-png-para-svg/index.html",
        ),
        "transformar-imagem-em-svg": page(
          "pages/transformar-imagem-em-svg/index.html",
        ),
      },
    },
  },
  test: {
    include: ["src/**/*.test.ts", "mcp/**/*.test.ts"],
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      // Thresholds apply only where a number means something. A project-wide number rewards testing easy code.
      // The DOM and WASM code in src/ is covered end to end by Playwright; the pure logic that unit tests can
      // reach lives in these files, so that is where the numbers are enforced.
      include: [
        "src/security-headers.ts",
        "scripts/spdx-allowed.mjs",
        "mcp/protocol.ts",
        "mcp/tools.ts",
      ],
      exclude: ["**/*.test.ts"],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 85 },
    },
  },
});
