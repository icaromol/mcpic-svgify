import { toolBuild } from "@mcpic/config/tsdown";
import { defineConfig } from "tsdown";

// The engine as a package. The output is dist-core/ because dist/ holds the site.
export default defineConfig({
  ...toolBuild,
  entry: ["src/core/trace.ts"],
  root: "src/core",
  outDir: "dist-core",
  tsconfig: "tsconfig.core.json",
  // The bundled loader looks for the WASM next to itself. The engine is Apache-2.0, so its
  // license and notice ship with it.
  copy: [
    "src/vendor/inkvec/inkvec_wasm_bg.wasm",
    { from: "src/vendor/inkvec/LICENSE", to: "dist-core/inkvec" },
    { from: "src/vendor/inkvec/NOTICE", to: "dist-core/inkvec" },
  ],
});
