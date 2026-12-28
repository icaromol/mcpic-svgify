import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { tools } from "../src/mcp/tools.ts";
import { handleMessage } from "./protocol.ts";

async function traceFile(args: Record<string, unknown>) {
  const tool = tools.find(({ name }) => name === "vectorize");
  if (!tool) throw new Error("vectorize is not exported");
  return tool.run(args);
}

function fixture(name: string): string {
  return fileURLToPath(new URL(`../e2e/fixtures/${name}`, import.meta.url));
}

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "svgify-mcp-"));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

function call(args: unknown) {
  return handleMessage({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "vectorize", arguments: args },
  });
}

describe("protocol", () => {
  it("answers initialize with the client's version when it is supported", async () => {
    const reply = await handleMessage({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05" },
    });
    expect(reply?.result).toMatchObject({
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "svgify" },
    });
  });

  it("falls back to the latest version it knows for an unknown one", async () => {
    const reply = await handleMessage({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "1999-01-01" },
    });
    expect(reply?.result).toMatchObject({ protocolVersion: "2025-06-18" });
  });

  it("sends no reply to a notification", async () => {
    expect(
      await handleMessage({
        jsonrpc: "2.0",
        method: "notifications/initialized",
      }),
    ).toBeUndefined();
  });

  it("lists one tool with a required path", async () => {
    const reply = await handleMessage({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    const { tools } = (reply?.result ?? { tools: [] }) as {
      tools: { name: string; inputSchema: { required: string[] } }[];
    };
    expect(tools.map((t) => t.name)).toEqual(["vectorize"]);
    expect(tools[0]?.inputSchema.required).toEqual(["path"]);
  });

  it("describes the tool with the words people search for", () => {
    const description = (tools[0]?.description ?? "").toLowerCase();
    for (const synonym of [
      "svgify",
      "image to svg",
      "trace",
      "raster to vector",
    ]) {
      expect(description).toContain(synonym);
    }
  });

  it("rejects an unknown method, an unknown tool and a malformed message", async () => {
    expect(
      (await handleMessage({ jsonrpc: "2.0", id: 3, method: "nope" }))?.error
        ?.code,
    ).toBe(-32601);
    expect(
      (
        await handleMessage({
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: { name: "nope" },
        })
      )?.error?.code,
    ).toBe(-32602);
    expect((await handleMessage({ hello: "world" }))?.error?.code).toBe(-32600);
  });
});

describe("vectorize", () => {
  for (const file of [
    "sample.png",
    "sample.jpg",
    "sample.webp",
    "sample.gif",
    "sample.bmp",
  ]) {
    it(`traces ${file} and writes an SVG next to a copy`, async () => {
      const folder = await mkdtemp(join(dir, "fmt-"));
      const copy = join(folder, file);
      await writeFile(copy, await readFile(fixture(file)));
      const result = await traceFile({ path: copy });
      expect(result.isError, result.content[0]?.text).toBeUndefined();
      const summary = JSON.parse(result.content[0]?.text ?? "{}");
      expect(summary.nodes).toBeGreaterThan(0);
      expect(summary.output_path).toBe(copy.replace(/\.[a-z]+$/, ".svg"));
      expect(await readFile(summary.output_path, "utf8")).toContain("<svg");
    });
  }

  it("refuses to overwrite unless asked", async () => {
    const out = join(dir, "twice.svg");
    const args = { path: fixture("sample.png"), output_path: out };
    expect((await traceFile(args)).isError).toBeUndefined();
    const second = await traceFile(args);
    expect(second.isError).toBe(true);
    expect(second.content[0]?.text).toContain("overwrite");
    expect(
      (await traceFile({ ...args, overwrite: true })).isError,
    ).toBeUndefined();
  });

  it("returns the SVG in the reply by default and leaves it out on request", async () => {
    const args = { path: fixture("sample.png") };
    const withSvg = await traceFile({
      ...args,
      output_path: join(dir, "inline.svg"),
    });
    expect(withSvg.content).toHaveLength(2);
    expect(withSvg.content[1]?.text).toContain("<svg");

    const without = await traceFile({
      ...args,
      output_path: join(dir, "quiet.svg"),
      include_svg: false,
    });
    expect(without.isError).toBeUndefined();
    expect(without.content).toHaveLength(1);
    expect(await readFile(join(dir, "quiet.svg"), "utf8")).toContain("<svg");
  });

  it("explains each way it can fail", async () => {
    const text = async (args: Record<string, unknown>) =>
      (await traceFile(args)).content[0]?.text ?? "";
    expect(await text({})).toContain("Missing `path`");
    expect(await text({ path: "relative.png" })).toContain("absolute");
    expect(await text({ path: "/tmp/notes.txt" })).toContain(
      "Unsupported file type",
    );
    expect(await text({ path: join(dir, "missing.png") })).toContain(
      "Could not find",
    );
    expect(
      await text({
        path: fixture("sample.png"),
        output_path: join(dir, "x.png"),
      }),
    ).toContain(".svg");
    const bad = join(dir, "garbage.png");
    await writeFile(bad, "not an image");
    expect(await text({ path: bad })).toContain("Could not trace");
  });

  it("turns a failed write into a tool error", async () => {
    const result = await traceFile({
      path: fixture("sample.png"),
      output_path: join(dir, "no-such-folder", "out.svg"),
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain("Could not write");
  });

  it("answers over tools/call with the summary first", async () => {
    const reply = await call({
      path: fixture("sample.png"),
      output_path: join(dir, "call.svg"),
    });
    const content = ((reply?.result ?? {}) as { content: { text: string }[] })
      .content;
    expect(JSON.parse(content[0]?.text ?? "{}")).toHaveProperty("nodes");
  });
});

describe("stdio transport", () => {
  it("answers one JSON message per line and nothing else on stdout", async () => {
    const child = spawn(
      "node",
      [fileURLToPath(new URL("./server.ts", import.meta.url))],
      {
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    let out = "";
    child.stdout.on("data", (chunk) => {
      out += chunk;
    });
    const send = (message: unknown) =>
      child.stdin.write(`${JSON.stringify(message)}\n`);
    send({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18" },
    });
    send({ jsonrpc: "2.0", method: "notifications/initialized" });
    send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    child.stdin.write("{not json\n");

    await vi.waitFor(() => expect(out.trim().split("\n")).toHaveLength(3), {
      timeout: 5000,
    });
    child.kill();

    const replies = out
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    expect(replies.map((r) => r.id)).toEqual([1, 2, null]);
    expect(replies[2].error.code).toBe(-32700);
  });
});
