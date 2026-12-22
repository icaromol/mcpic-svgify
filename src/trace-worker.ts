import init, {
  type Intake,
  prepare,
  structure_json,
  trace_rgba_json,
} from "./vendor/inkvec/inkvec_wasm.js";

const MAX_DIMENSION = 1024;
const TRACE_OPTIONS = JSON.stringify({ mode: "quality" });
const BYTES_OPTIONS = JSON.stringify({
  mode: "quality",
  max_dim: MAX_DIMENSION,
});

type TraceRequest =
  | { id: number; bytes: ArrayBuffer }
  | { id: number; pixels: ArrayBuffer; width: number; height: number };

type TraceResponse =
  | { id: number; ok: true; svg: string; nodes: number; milliseconds: number }
  | { id: number; ok: false; error: string; undecodable?: true };

interface WorkerScope {
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<TraceRequest>) => void,
  ): void;
  postMessage(message: TraceResponse): void;
}

const scope = self as unknown as WorkerScope;
let engine: Promise<void> | undefined;

function loadEngine(): Promise<void> {
  engine ??= init().then(() => undefined);
  return engine;
}

function readBytes(bytes: Uint8Array): Intake | undefined {
  try {
    return prepare(bytes, BYTES_OPTIONS);
  } catch {
    return undefined;
  }
}

async function trace(request: TraceRequest) {
  const { id } = request;
  try {
    await loadEngine();
    const started = performance.now();
    let svg: string;
    if ("bytes" in request) {
      const intake = readBytes(new Uint8Array(request.bytes));
      if (!intake) {
        scope.postMessage({
          id,
          ok: false,
          error: "undecodable",
          undecodable: true,
        });
        return;
      }
      try {
        svg = intake.trace();
      } finally {
        intake.free();
      }
    } else {
      svg = trace_rgba_json(
        new Uint8Array(request.pixels),
        request.width,
        request.height,
        TRACE_OPTIONS,
      );
    }
    const milliseconds = performance.now() - started;
    const structure = JSON.parse(structure_json(svg)) as { nodes?: number };
    scope.postMessage({
      id,
      ok: true,
      svg,
      nodes: structure.nodes ?? 0,
      milliseconds,
    });
  } catch (error) {
    scope.postMessage({
      id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

scope.addEventListener("message", (event) => {
  void trace(event.data);
});
