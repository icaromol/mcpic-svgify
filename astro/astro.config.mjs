import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://open-svgify.vercel.app",
  outDir: "../dist-astro",
  publicDir: "../public",
  trailingSlash: "never",
  build: { format: "file", assets: "assets" },
  vite: {
    build: {
      // Astro forces target "esnext", which drops -webkit-mask and the light-dark() fallbacks.
      // These are Vite's own default targets, so the CSS matches the other pages byte for byte.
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
