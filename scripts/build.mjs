// Vite builds the ten landing pages into dist/. Astro builds the home page into dist-astro/.
// The home is the only page Astro owns for now, so merging is copying its HTML and assets
// into dist/: asset names carry content hashes, so the two builds cannot collide.
import { spawnSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

rmSync("dist-astro", { force: true, recursive: true });
run("pnpm", ["exec", "vite", "build"]);
run("pnpm", ["exec", "astro", "build"], { cwd: "astro" });
cpSync("dist-astro/index.html", "dist/index.html");
cpSync("dist-astro/assets", "dist/assets", { recursive: true });
