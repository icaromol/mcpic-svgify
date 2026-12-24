import { toolBuild } from "@mcpic/config/tsdown";
import { defineConfig } from "tsdown";

// The engine and the MCP tools as a package. The output is dist-core/ because dist/ holds the site.
export default defineConfig({
  ...toolBuild,
  entry: ["src/core/trace.ts", "src/mcp/tools.ts"],
  root: "src",
  outDir: "dist-core",
  // Keeps the source layout, so the relative path to the WASM is the same built and unbuilt.
  unbundle: true,
  // The engine is Apache-2.0, so its license and notice ship with the WASM.
  copy: ["inkvec_wasm_bg.wasm", "LICENSE", "NOTICE"].map((file) => ({
    from: `src/vendor/inkvec/${file}`,
    to: "dist-core/vendor/inkvec",
  })),
});
