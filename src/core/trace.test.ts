import { readFile } from "node:fs/promises";
import { beforeAll, expect, test } from "vitest";
import {
  countNodes,
  loadEngine,
  traceBytes,
  traceRgba,
  UndecodableError,
} from "./trace";

async function read(path: string): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await readFile(new URL(path, import.meta.url)));
}

beforeAll(async () => {
  await loadEngine(await read("../vendor/inkvec/inkvec_wasm_bg.wasm"));
});

test("runs without a DOM", () => {
  expect(typeof document).toBe("undefined");
  expect(typeof window).toBe("undefined");
});

test.each(["png", "jpg", "webp", "gif", "bmp"])(
  "traces %s bytes",
  async (extension) => {
    const svg = traceBytes(
      await read(`../../e2e/fixtures/sample.${extension}`),
    );
    expect(svg).toContain("<svg");
    expect(countNodes(svg)).toBeGreaterThan(0);
  },
);

test("traces raw RGBA pixels", () => {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x - size / 2, y - size / 2) < size / 4) {
        pixels.set([0, 0, 0, 255], (y * size + x) * 4);
      }
    }
  }
  const svg = traceRgba(pixels, size, size);
  expect(svg).toContain("<svg");
  expect(countNodes(svg)).toBeGreaterThan(0);
});

test.each(["quality", "balanced", "fast"] as const)(
  "traces raw pixels in %s mode",
  (mode) => {
    const size = 32;
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 8; y < 24; y++) {
      for (let x = 8; x < 24; x++) {
        pixels.set([0, 0, 0, 255], (y * size + x) * 4);
      }
    }
    expect(traceRgba(pixels, size, size, mode)).toMatch(
      /<(path|rect|polygon) /,
    );
  },
);

test("reports bytes it cannot decode", () => {
  expect(() => traceBytes(new Uint8Array([1, 2, 3]))).toThrow(UndecodableError);
});
