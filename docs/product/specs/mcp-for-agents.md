# Spec: an MCP server for Svgify

**Status: prototype. A local server exists in [`mcp/`](../../../mcp/); it is not published.** There is no package to install, no domain and no release date.

## What this is

An MCP (Model Context Protocol) server lets an AI assistant or agent call a tool without a person in a browser. This one lets an agent turn a local image into an editable SVG with the same Inkvec engine as the web page, and see the node count before it uses the result.

## What exists

- **A local stdio server** with one tool, `svgify_trace`. The host starts it on the user's machine and talks to it over stdin and stdout. See [`mcp/README.md`](../../../mcp/README.md) for the arguments.
- **No dependencies.** The protocol part is about 70 lines (`initialize`, `ping`, `tools/list`, `tools/call`), so the project's dependency rules are untouched. The engine is the WASM file already in `src/vendor/inkvec`.
- **Same output as the page** for PNG, JPG, WEBP, GIF and BMP: the same engine, mode and 1024 px cap. The sample PNG traces to the same node count in both.
- **Tests plus one real host.** `mcp/mcp.test.ts` covers the protocol, each format, each error and the stdio transport. On 2026-12-14 Claude Code 2.1.345 (`claude -p` with `--mcp-config`) called `svgify_trace` on the sample scene: it wrote the SVG, reported 99 nodes (the same as the page), refused to overwrite an existing file, and refused a relative path, each with the exact message. One host only; Claude Desktop and Cursor are untried.

## Privacy

The web page's promise ("your image never leaves this tab") is about the web page. This server is a different surface and has its own statement, which holds only for what is built:

- It reads the file at the path the agent gives it and writes the SVG to disk. It opens no network connection and has no dependency that could.
- The agent's host decides what it sends to its own model provider. If the host returns the SVG or the image to a model, that is the host's doing, not this server's.
- A remote server would receive the image. None exists, and none is planned until this section can say what it keeps.

Nothing on the landing page may mix the two promises. The landing's card says only that the MCP is in development and not available yet, and that the page's privacy notes cover the web app.

## Decisions taken in the prototype

| Choice | Why |
| --- | --- |
| Local stdio, not remote | The image stays on the machine, and no hosting, domain or upload limit is needed |
| One tool | One job: image in, SVG and its node count out |
| Paths, not file contents | A path keeps big images out of the model's context |
| No overwrite by default | An agent calling the tool twice must not destroy a file the user edited |
| AVIF refused | The engine does not decode it outside a browser; the error says so |
| Node 24 running `.ts` directly | The repo already requires Node 24; there is no build step to maintain |

## Open questions

1. **Publishing.** An npm package would need a build to JavaScript, a name, and a decision on the license notice for the bundled engine (Apache-2.0, see `src/vendor/inkvec/LICENSE`).
2. **More hosts.** One real host works (Claude Code). Try Claude Desktop and Cursor and record what each showed and what broke. Observed in the first run: the reply carries the whole SVG (up to 20 KB) into the model's context; the `include_svg: false` option (SVG-63) leaves it out.
3. **A second tool.** Only if an agent needs it: for example reporting the node count without writing a file.
4. **Discovery.** How agents and directories find an MCP server. Research it with sources before claiming anything.
5. **"Best for agents", measurably.** A set of tasks, the time to a result and the success rate. An adjective is not a criterion.
6. **A remote server.** Whether one is worth having, given it must receive the image. Needs its own privacy statement first.
