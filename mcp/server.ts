// Svgify MCP server, prototype. Speaks MCP over stdio: one JSON message per line
// on stdin and stdout. Nothing but MCP messages may go to stdout.
// Run: node mcp/server.ts
import { createInterface } from "node:readline";
import { handleMessage } from "./protocol.ts";

function send(reply: unknown): void {
  process.stdout.write(`${JSON.stringify(reply)}\n`);
}

const lines = createInterface({ input: process.stdin });
let pending = Promise.resolve();

lines.on("line", (line) => {
  if (line.trim() === "") return;
  pending = pending.then(async () => {
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      send({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      });
      return;
    }
    try {
      const reply = await handleMessage(message);
      if (reply) send(reply);
    } catch (error) {
      // One failed request must not stop the queue or go unanswered.
      const id = (message as { id?: string | number } | null)?.id;
      if (id !== undefined) {
        send({
          jsonrpc: "2.0",
          id,
          error: {
            code: -32603,
            message: error instanceof Error ? error.message : "Internal error",
          },
        });
      }
    }
  });
});
