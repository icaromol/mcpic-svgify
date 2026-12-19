export interface TraceResult {
  svg: string;
  nodes: number;
  milliseconds: number;
}

interface TraceRequest {
  id: number;
  pixels: ArrayBuffer;
  width: number;
  height: number;
}

type TraceResponse =
  | { id: number; ok: true; svg: string; nodes: number; milliseconds: number }
  | { id: number; ok: false; error: string };

interface PendingTrace {
  resolve: (result: TraceResult) => void;
  reject: (error: Error) => void;
}

const MAX_DIMENSION = 1024;
const IDLE_TIMEOUT_MS = 5 * 60 * 1000;

let worker: Worker | undefined;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let nextId = 0;
const pending = new Map<number, PendingTrace>();

function failAll(message: string) {
  for (const request of pending.values()) {
    request.reject(new Error(message));
  }
  pending.clear();
}

function getWorker(): Worker {
  if (worker) return worker;

  const created = new Worker(new URL("./trace-worker.ts", import.meta.url), {
    type: "module",
  });

  created.addEventListener("message", (event: MessageEvent<TraceResponse>) => {
    const response = event.data;
    const request = pending.get(response.id);
    if (!request) return;
    pending.delete(response.id);
    if (pending.size === 0) startIdleTimer();
    if (response.ok) {
      request.resolve({
        svg: response.svg,
        nodes: response.nodes,
        milliseconds: response.milliseconds,
      });
    } else {
      request.reject(new Error(response.error));
    }
  });

  created.addEventListener("error", (event) => {
    failAll(event.message || "The vectorizer worker failed.");
    stopIdleTimer();
    created.terminate();
    if (worker === created) worker = undefined;
  });

  worker = created;
  return created;
}

function stopIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = undefined;
}

// The WASM never gives memory back, so an idle worker is terminated and created again on demand.
function startIdleTimer() {
  stopIdleTimer();
  idleTimer = setTimeout(() => {
    if (pending.size > 0) return;
    worker?.terminate();
    worker = undefined;
  }, IDLE_TIMEOUT_MS);
}

export function cancelTrace() {
  if (pending.size === 0) return;
  stopIdleTimer();
  worker?.terminate();
  worker = undefined;
  failAll("Cancelled");
}

export async function traceImage(file: File): Promise<TraceResult> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("Canvas 2D is not available in this browser.");
    }
    context.drawImage(bitmap, 0, 0, width, height);

    const image = context.getImageData(0, 0, width, height);
    const pixels = new Uint8Array(image.data);

    const id = ++nextId;
    const target = getWorker();
    return await new Promise<TraceResult>((resolve, reject) => {
      pending.set(id, { resolve, reject });
      try {
        target.postMessage(
          { id, pixels: pixels.buffer, width, height } satisfies TraceRequest,
          [pixels.buffer],
        );
      } catch (error) {
        pending.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  } finally {
    bitmap.close();
  }
}
