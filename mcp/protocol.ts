import { TRACE_TOOL, traceFile } from "./tools.ts";

export const SERVER_INFO = { name: "svgify", version: "0.0.0-prototype" };
const SUPPORTED_VERSIONS = ["2025-06-18", "2024-11-05"] as const;

interface Request {
  jsonrpc: "2.0";
  id?: string | number;
  method: string;
  params?: Record<string, unknown>;
}

interface Reply {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

function error(id: Reply["id"], code: number, message: string): Reply {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function isRequest(value: unknown): value is Request {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as Request).jsonrpc === "2.0" &&
    typeof (value as Request).method === "string"
  );
}

// Returns the reply to send, or undefined for a notification (no reply allowed).
export async function handleMessage(
  message: unknown,
): Promise<Reply | undefined> {
  if (!isRequest(message)) return error(null, -32600, "Invalid Request");
  const { id, method, params } = message;
  if (id === undefined) return undefined;

  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      const version =
        SUPPORTED_VERSIONS.find((v) => v === asked) ?? SUPPORTED_VERSIONS[0];
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: version,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      };
    }
    case "ping":
      return { jsonrpc: "2.0", id, result: {} };
    case "tools/list":
      return { jsonrpc: "2.0", id, result: { tools: [TRACE_TOOL] } };
    case "tools/call": {
      if (params?.name !== TRACE_TOOL.name) {
        return error(id, -32602, `Unknown tool: ${String(params?.name)}`);
      }
      return { jsonrpc: "2.0", id, result: await traceFile(params.arguments) };
    }
    default:
      return error(id, -32601, `Method not found: ${method}`);
  }
}
