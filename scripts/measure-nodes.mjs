// Counts the nodes the vendored Inkvec WASM produces per logo, outside the browser.
// The canonical numbers come from Inkvec 0.3.1, `quality`, `max_dim: 1024`, metric
// `structure_json().nodes`, which is what the app shows. The research counted anchors with its
// own parser instead. The canonical check allows ±4 because the browser downscales with the
// canvas resampler before tracing, and the resampler alone moves the count.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  initSync,
  structure_json,
  trace,
} from "../src/vendor/inkvec/inkvec_wasm.js";

const MODES = ["fast", "quality"];
const CANONICAL = {
  "Pepsi-Emblema.jpg": 16,
  "Arcos-dourados-do-macdonalds.jpeg": 27,
};
const TOLERANCE = 4;

const fromRoot = (path) =>
  fileURLToPath(new URL(`../${path}`, import.meta.url));

function fail(message) {
  console.error(message);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    input: { type: "string", default: fromRoot(".ralph-input/logos") },
    out: {
      type: "string",
      default: fromRoot("docs/engineering/data/nos-por-logo.csv"),
    },
    only: { type: "string" },
    modes: { type: "string", default: MODES.join(",") },
    "check-canonical": { type: "boolean", default: false },
  },
});

const requestedModes = values.modes.split(",");
const unknownModes = requestedModes.filter((mode) => !MODES.includes(mode));
if (unknownModes.length > 0) fail(`Unknown mode: ${unknownModes.join(", ")}`);
const modes = MODES.filter((mode) => requestedModes.includes(mode));

const files = readdirSync(values.input, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .sort();
const only = values.only?.split(",");
const missing = only?.filter((name) => !files.includes(name)) ?? [];
if (missing.length > 0) fail(`Not in ${values.input}: ${missing.join(", ")}`);
const logos = only ? files.filter((name) => only.includes(name)) : files;

if (values["check-canonical"]) {
  const absent = Object.keys(CANONICAL).filter((name) => !logos.includes(name));
  if (absent.length > 0 || !modes.includes("quality")) {
    fail(
      `--check-canonical needs mode quality and the files ${Object.keys(CANONICAL).join(", ")}`,
    );
  }
}

initSync({
  module: readFileSync(fromRoot("src/vendor/inkvec/inkvec_wasm_bg.wasm")),
});

function measure(bytes, mode) {
  try {
    const started = performance.now();
    const svg = trace(bytes, JSON.stringify({ mode, max_dim: 1024 }));
    const milliseconds = Math.round(performance.now() - started);
    return {
      nodes: JSON.parse(structure_json(svg)).nodes,
      paths: (svg.match(/<path\b/g) || []).length,
      milliseconds,
      error: "",
    };
  } catch (error) {
    return {
      nodes: "",
      paths: "",
      milliseconds: "",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

const rows = logos.flatMap((logo) => {
  const bytes = readFileSync(join(values.input, logo));
  return modes.map((mode) => ({ logo, mode, ...measure(bytes, mode) }));
});

function csvField(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const lines = rows.map((row) =>
  [row.logo, row.mode, row.nodes, row.paths, row.milliseconds, row.error]
    .map(csvField)
    .join(","),
);
mkdirSync(dirname(values.out), { recursive: true });
writeFileSync(
  values.out,
  `${["logo,modo,nos,paths,tempo_ms,erro", ...lines].join("\n")}\n`,
);

if (values["check-canonical"]) {
  const differences = Object.entries(CANONICAL).flatMap(([logo, expected]) => {
    const row = rows.find((r) => r.logo === logo && r.mode === "quality");
    if (row.error) return [`${logo}: ${row.error}`];
    const difference = row.nodes - expected;
    return Math.abs(difference) > TOLERANCE
      ? [
          `${logo}: ${row.nodes} nodes, expected ${expected} ± ${TOLERANCE} (difference ${difference})`,
        ]
      : [];
  });
  if (differences.length > 0) fail(differences.join("\n"));
  console.log("canonico ok");
}
