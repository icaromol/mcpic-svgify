# Svgify MCP server (prototype)

A local MCP server that turns an image file into an editable SVG with the same Inkvec engine the web page uses. It is the engine behind `vectorize`, the vector tool of the [mcpic](https://github.com/icaromol/mcpic) suite, whose server is `@mcpic/mcp`. The name `vectorize` arrives with the next major release; until then the published packages do not have it. **Prototype.** The stdio server is not part of the npm package. The web page's privacy notes cover the web page only; see [the spec](../docs/product/specs/mcp-for-agents.md) for this server's own.

## Run it

Needs Node 26 or later (it runs the TypeScript files directly) and a checkout of this repository.

```sh
node mcp/server.ts
```

It speaks MCP over stdio: one JSON message per line on stdin and stdout. To add it to a host, point the host at that command. For a host that reads a `mcpServers` object:

```json
{
  "mcpServers": {
    "svgify": {
      "command": "node",
      "args": ["/absolute/path/to/svgify/mcp/server.ts"]
    }
  }
}
```

## The tool

`vectorize`

The name `vectorize` arrives with the next major release. Until then the published `@mcpic/svgify` and `@mcpic/mcp` packages do not have it.

| Argument | Required | What it does |
| --- | --- | --- |
| `path` | yes | Absolute path of the image: PNG, JPG, WEBP, GIF or BMP, up to 25 MB |
| `output_path` | no | Absolute path ending in `.svg`. Defaults to the image's path with `.svg` |
| `overwrite` | no | Replace the output if it exists. Defaults to `false` |
| `include_svg` | no | Return the SVG text in the reply when it is 20 KB or smaller. Defaults to `true`; pass `false` to keep it out of the conversation and read the file instead |

It writes the SVG to disk and returns the node count, the file sizes and the time. If the SVG is 20 KB or smaller it is also returned in the reply, unless `include_svg` is `false`. Above 500 nodes the reply carries the same warning as the page.

## Differences from the web page

- AVIF is not accepted here. The page decodes AVIF with the browser; the engine does not decode it on its own.
- The image is read from a path on your machine, so the host can only trace files you let it name.

## Use it as a package

The tool definitions are exported as `@mcpic/svgify/mcp` (`tools`, from `src/mcp/tools.ts`) and the engine as `@mcpic/svgify`. `npm install @mcpic/svgify` brings both already built. Installing from Git builds them, so pnpm needs the package allowed in `allowBuilds`.

## Tests

`pnpm test` runs `mcp/mcp.test.ts`: the protocol, every accepted format, each error message and the stdio transport. Besides the test client, Claude Code 2.1.345 has called the tool (2026-12-14). No other host has been tried.
