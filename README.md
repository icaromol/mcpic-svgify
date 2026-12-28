# Svgify

**Website:** [svgify.mcpic.app](https://svgify.mcpic.app)

<p><a href="https://github.com/icaromol/mcpic"><img src="https://raw.githubusercontent.com/icaromol/mcpic/main/brand/icon-48.png" alt="" width="20" height="20"></a> Part of <a href="https://github.com/icaromol/mcpic">mcpic</a>, free image tools for AI agents.</p>

Turn a PNG, JPG, WEBP, GIF, BMP or AVIF image into a clean, editable SVG, entirely in your browser. No upload, no account, no watermark.

**Live:** https://svgify.mcpic.app (English, and [pt-BR](https://svgify.mcpic.app/pt))
**Status:** see the [latest release](https://github.com/icaromol/svgify/releases/latest). Free and open source ([AGPL-3.0-or-later](LICENSE)).

## Place in the suite

[mcpic](https://github.com/icaromol/mcpic) is a suite of free local image tools. Its MCP server, `@mcpic/mcp`, gets each tool from an engine package. This repository is the Svgify engine, the one behind the suite's vector tool, `vectorize`.

## What it is for

Svgify is built for **flat logos, icons and simple illustrations**. It traces them with [Inkvec](src/vendor/inkvec/) and aims for few nodes, so the SVG you download is one you can actually open and edit.

On the same Pepsi logo, a VTracer-based converter produces 1,018 nodes and Svgify produces 16. Across a 31-logo test corpus, 14 Inkvec files opened with fewer than 150 nodes and none of the VTracer ones did. Counts are of path nodes in the downloaded SVGs. `node scripts/measure-nodes.mjs` re-counts them offline and checks the Pepsi and McDonald's logos against the published numbers within a tolerance of 4 nodes (see [`docs/engineering/reducao-de-pontos.md`](docs/engineering/reducao-de-pontos.md)).

**What it is not.** Photos and images with gradients or fine text produce large, heavy files, and the page warns you above 500 nodes. Colour fidelity is not Svgify's strength: VTracer is more faithful on colour. Svgify trades some of that for an editable file.

## How it works

```
image ──► Web Worker ──► Inkvec (WebAssembly) ──► SVG ──► preview, node count, download
```

- The trace runs on your device in a Web Worker. There is no upload step and no server-side storage.
- The code in this repository has no cookies, analytics or telemetry. That covers the code, not any hosted site.
- The initial JavaScript budget is 70 kB and the total JavaScript budget is 200 kB, enforced in CI by `size-limit`. The Inkvec engine itself is a separate 5.3 MB WebAssembly file, loaded when you convert.

## Use it from an AI agent (MCP, prototype)

A local [MCP](https://modelcontextprotocol.io) server turns an image file into an SVG with the same engine, with one tool, `vectorize`. The name `vectorize` arrives with the next major release; until then the published `@mcpic/svgify` and `@mcpic/mcp` packages do not have it. It runs on your machine over stdio, reads the file from disk and sends it nowhere.

**Prototype.** You run the server from a checkout (Node 26 or newer). It has been tried in Claude Code; Claude Desktop and Cursor are not tested yet. Setup, arguments and limits are in [`mcp/README.md`](mcp/README.md), the design in [`docs/product/specs/mcp-for-agents.md`](docs/product/specs/mcp-for-agents.md).

## Use it as a package

The engine and the MCP tool, without the web page and without the stdio server. Needs Node 24 or newer.

```sh
npm install @mcpic/svgify
```

```js
import { tools } from "@mcpic/svgify/mcp";

const vectorize = tools.find((tool) => tool.name === "vectorize");
const result = await vectorize.run({ path: "/absolute/path/to/logo.png" });
console.log(result.content[0].text);
```

The name `vectorize` arrives with the next major release. Until then the published `@mcpic/svgify` does not have it, so this example only works once that release is out.

This writes `logo.svg` next to the image. The engine alone is the `@mcpic/svgify` entry.

## Run it locally

Needs Node 26 or newer and pnpm 12.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| Command | What it does |
| --- | --- |
| `pnpm check` | Biome (warnings are errors) and the TypeScript build |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | Playwright on Chromium; builds and serves the site first |
| `pnpm build` | Production build into `dist/` |
| `pnpm build:core` | The package (`@mcpic/svgify` and `@mcpic/svgify/mcp`) into `dist-core/` |
| `pnpm size` | Bundle budgets, run after a build |

## Project

- **Roadmap and decisions:** [`docs/product/backlog.md`](docs/product/backlog.md) and [`docs/product/decisions.md`](docs/product/decisions.md).
- **Browser-only by design.** There is no backend ([D-002](docs/product/decisions.md)). Anything that would need one is a separate decision.
- **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md). Security reports go through [SECURITY.md](SECURITY.md). By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[AGPL-3.0-or-later](LICENSE). The bundled Inkvec engine is Apache-2.0; see [`src/vendor/inkvec/LICENSE`](src/vendor/inkvec/LICENSE) and [`NOTICE`](src/vendor/inkvec/NOTICE).
