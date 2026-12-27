// The engine: Inkvec (Apache-2.0, see ../vendor/inkvec) behind plain data. No DOM and no Node
// modules: the caller decodes, reads files and measures time.
import init, {
  type Intake,
  prepare,
  structure_json,
  trace_rgba_json,
} from "../vendor/inkvec/inkvec_wasm.js";

/** Longest side the tracer works at. */
export const MAX_DIMENSION = 1024;

/** How hard the engine works. `balanced` is many times faster than `quality` on flat art. */
export type TraceMode = "quality" | "balanced" | "fast";
const BYTES_OPTIONS = JSON.stringify({
  mode: "quality",
  max_dim: MAX_DIMENSION,
});

/** The engine could not decode the image bytes. */
export class UndecodableError extends Error {}

let engine: Promise<void> | undefined;

/**
 * Loads the WASM once. Without `wasm`, it is fetched from next to the module (browser and
 * bundlers); Node passes the bytes of `inkvec_wasm_bg.wasm`.
 */
export function loadEngine(wasm?: Uint8Array<ArrayBuffer>): Promise<void> {
  engine ??= init(wasm && { module_or_path: wasm }).then(() => undefined);
  return engine;
}

/** Traces an encoded image (PNG, JPEG, WebP, GIF or BMP) to SVG. */
export function traceBytes(bytes: Uint8Array): string {
  let intake: Intake;
  try {
    intake = prepare(bytes, BYTES_OPTIONS);
  } catch (error) {
    throw new UndecodableError(
      error instanceof Error ? error.message : String(error),
    );
  }
  try {
    return intake.trace();
  } finally {
    intake.free();
  }
}

/** Traces straight RGBA8 pixels, row-major, `width * height * 4` bytes, to SVG. */
export function traceRgba(
  pixels: Uint8Array,
  width: number,
  height: number,
  mode: TraceMode = "quality",
): string {
  return trace_rgba_json(pixels, width, height, JSON.stringify({ mode }));
}

/** Number of path nodes in an SVG. */
export function countNodes(svg: string): number {
  return (JSON.parse(structure_json(svg)) as { nodes?: number }).nodes ?? 0;
}
