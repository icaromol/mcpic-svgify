export interface TraceResult {
  svg: string;
  nodes: number;
  milliseconds: number;
}

type TraceRequest =
  | { id: number; bytes: ArrayBuffer }
  | { id: number; pixels: ArrayBuffer; width: number; height: number };

type TraceResponse =
  | { id: number; ok: true; svg: string; nodes: number; milliseconds: number }
  | { id: number; ok: false; error: string; undecodable?: true };

interface PendingTrace {
  resolve: (result: TraceResult | undefined) => void;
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
    } else if (response.undecodable) {
      request.resolve(undefined);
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

export function cancelTrace(): void {
  if (pending.size === 0) return;
  stopIdleTimer();
  worker?.terminate();
  worker = undefined;
  failAll("Cancelled");
}

function send(
  request: TraceRequest,
  transfer: ArrayBuffer,
): Promise<TraceResult | undefined> {
  const target = getWorker();
  return new Promise((resolve, reject) => {
    pending.set(request.id, { resolve, reject });
    try {
      target.postMessage(request, [transfer]);
    } catch (error) {
      pending.delete(request.id);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

export async function traceImage(file: File): Promise<TraceResult> {
  if (file.type === "image/jpeg") {
    const bytes = await file.arrayBuffer();
    const traced = await send({ id: ++nextId, bytes }, bytes);
    if (traced) return traced;
  }
  return traceDecodedPixels(file);
}

async function traceDecodedPixels(file: File): Promise<TraceResult> {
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

    const traced = await send(
      { id: ++nextId, pixels: pixels.buffer, width, height },
      pixels.buffer,
    );
    if (!traced) throw new Error("The vectorizer could not read this image.");
    return traced;
  } finally {
    bitmap.close();
  }
}
