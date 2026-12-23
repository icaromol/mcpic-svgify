import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://open-svgify.vercel.app",
  outDir: "../dist",
  publicDir: "../public",
  trailingSlash: "never",
  build: { format: "file", assets: "assets" },
  vite: {
    build: {
      license: { fileName: "licenses.md" },
      // Astro forces target "esnext", which drops -webkit-mask and the light-dark() fallbacks.
      // These are Vite's own default targets.
      cssTarget: [
        "chrome111",
        "edge111",
        "firefox114",
        "safari16.4",
        "ios16.4",
      ],
    },
  },
});
