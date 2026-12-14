import { readFile, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join } from "node:path";
import {
  initSync,
  structure_json,
  trace,
} from "../src/vendor/inkvec/inkvec_wasm.js";

// Same engine, same mode and same size cap as the web page (src/trace-worker.ts,
// src/inkvec.ts), so a file traced here matches the one the page produces.
const TRACE_OPTIONS = JSON.stringify({ mode: "quality", max_dim: 1024 });
const NODE_WARNING_THRESHOLD = 500;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const INLINE_LIMIT_BYTES = 20 * 1024;

export const SUPPORTED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".bmp",
]);

export const TRACE_TOOL = {
  name: "svgify_trace",
  title: "Trace an image to SVG",
  description:
    "Turns a local image file into an editable SVG with the Inkvec tracer, on this machine. " +
    "Works best on logos, icons and flat illustrations; photos and gradients give large, messy files. " +
    "Writes the SVG next to the image (or to output_path) and returns the node count, file sizes " +
    "and time. The image is read from disk and is not sent anywhere.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: `Absolute path of the image. Accepted: ${[...SUPPORTED_EXTENSIONS].join(", ")}.`,
      },
      output_path: {
        type: "string",
        description:
          "Absolute path for the SVG. Defaults to the image's path with a .svg extension.",
      },
      overwrite: {
        type: "boolean",
        description: "Replace the output file if it exists. Defaults to false.",
      },
      include_svg: {
        type: "boolean",
        description:
          "Also return the SVG text in the reply (only when it is 20 KB or smaller). Defaults to true. Pass false to keep the SVG out of the conversation and read the file instead.",
      },
    },
    required: ["path"],
    additionalProperties: false,
  },
  annotations: {
    readOnlyHint: false,
    // overwrite: true replaces an existing file, so the tool can destroy content.
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false,
  },
} as const;

export interface ToolResult {
  content: { type: "text"; text: string }[];
  isError?: boolean;
}

let ready = false;

async function loadEngine(): Promise<void> {
  if (ready) return;
  const wasm = await readFile(
    new URL("../src/vendor/inkvec/inkvec_wasm_bg.wasm", import.meta.url),
  );
  initSync({ module: wasm });
  ready = true;
}

function fail(message: string): ToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  );
}

export async function traceFile(args: unknown): Promise<ToolResult> {
  const input = (args ?? {}) as Record<string, unknown>;
  const path = input.path;
  if (typeof path !== "string" || path === "") {
    return fail(
      "Missing `path`: give the absolute path of the image to trace.",
    );
  }
  if (!isAbsolute(path)) {
    return fail(`\`path\` must be absolute, got "${path}".`);
  }
  const extension = extname(path).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    return fail(
      `Unsupported file type "${extension || "none"}". Accepted: ${[...SUPPORTED_EXTENSIONS].join(", ")}.`,
    );
  }

  let target: string;
  if (input.output_path === undefined) {
    target = join(dirname(path), `${basename(path, extname(path))}.svg`);
  } else if (
    typeof input.output_path === "string" &&
    isAbsolute(input.output_path)
  ) {
    target = input.output_path;
  } else {
    return fail("`output_path` must be an absolute path.");
  }
  if (extname(target).toLowerCase() !== ".svg") {
    return fail(`The output file must end in .svg, got "${target}".`);
  }

  let size: number;
  try {
    size = (await stat(path)).size;
  } catch {
    return fail(`Could not find "${path}".`);
  }
  if (size > MAX_INPUT_BYTES) {
    return fail(
      `The file is ${formatBytes(size)}; the limit is ${formatBytes(MAX_INPUT_BYTES)}.`,
    );
  }
  if (input.overwrite !== true && (await exists(target))) {
    return fail(
      `"${target}" already exists. Pass overwrite: true or choose another output_path.`,
    );
  }

  let svg: string;
  let nodes: number;
  let seconds: number;
  try {
    await loadEngine();
    const bytes = new Uint8Array(await readFile(path));
    const started = performance.now();
    svg = trace(bytes, TRACE_OPTIONS);
    seconds = (performance.now() - started) / 1000;
    nodes = (JSON.parse(structure_json(svg)) as { nodes?: number }).nodes ?? 0;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return fail(
      `Could not trace "${path}" (${reason}). Try a PNG, JPG or WEBP file.`,
    );
  }

  const svgBytes = Buffer.byteLength(svg);
  try {
    // "wx" fails with EEXIST if the file appeared after the check above.
    await writeFile(target, svg, {
      flag: input.overwrite === true ? "w" : "wx",
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      return fail(
        `"${target}" already exists. Pass overwrite: true or choose another output_path.`,
      );
    }
    const reason = error instanceof Error ? error.message : String(error);
    return fail(`Could not write "${target}" (${reason}).`);
  }

  const summary = {
    output_path: target,
    nodes,
    input_size: formatBytes(size),
    svg_size: formatBytes(svgBytes),
    seconds: Number(seconds.toFixed(1)),
    ...(nodes > NODE_WARNING_THRESHOLD
      ? {
          warning: `This result has ${nodes} nodes, so it may be hard to edit. Try a simpler logo or a cleaner source image.`,
        }
      : {}),
  };
  const content: ToolResult["content"] = [
    { type: "text", text: JSON.stringify(summary, null, 2) },
  ];
  if (input.include_svg !== false && svgBytes <= INLINE_LIMIT_BYTES) {
    content.push({ type: "text", text: svg });
  }
  return { content };
}
