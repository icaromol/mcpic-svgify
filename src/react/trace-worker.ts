import {
  countNodes,
  loadEngine,
  traceBytes,
  traceRgba,
  UndecodableError,
} from "../core/trace";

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
async function trace(request: TraceRequest) {
  const { id } = request;
  try {
    await loadEngine();
    const started = performance.now();
    const svg =
      "bytes" in request
        ? traceBytes(new Uint8Array(request.bytes))
        : traceRgba(
            new Uint8Array(request.pixels),
            request.width,
            request.height,
          );
    const milliseconds = performance.now() - started;
    scope.postMessage({
      id,
      ok: true,
      svg,
      nodes: countNodes(svg),
      milliseconds,
    });
  } catch (error) {
    if (error instanceof UndecodableError) {
      scope.postMessage({
        id,
        ok: false,
        error: "undecodable",
        undecodable: true,
      });
      return;
    }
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
