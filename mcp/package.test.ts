import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const manifest = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

test("the package can be published as public", () => {
  expect(manifest.private).toBeUndefined();
  expect(manifest.publishConfig).toEqual({ access: "public" });
  expect(manifest.license).toBe("AGPL-3.0-or-later");
  expect(manifest.repository.url).toContain("icaromol/mcpic-svgify");
});

test("packing builds dist-core and ships nothing else", () => {
  expect(manifest.scripts.prepack).toBe("tsdown");
  expect(manifest.files).toEqual(["dist-core"]);
});

test("a consumer never has to fetch a Git dependency", () => {
  const runtime = {
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies,
  };
  for (const [name, spec] of Object.entries(runtime)) {
    expect(`${name}@${spec}`).not.toMatch(/git|https?:|file:|workspace:/);
  }
});
