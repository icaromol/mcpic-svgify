# Quality standard

What a change has to meet before it merges. CI enforces most of it; the rest is review. [CONTRIBUTING.md](../CONTRIBUTING.md) covers the workflow, this file covers the bar. Each section below is the bar for this project.

## Language and style

- TypeScript with strict settings (`tsc --build`), so a type mistake fails the build.
- Biome for lint and format, run as `biome check --error-on-warnings`, so a warning fails CI.
- File names are kebab-case; SEO pages are `<route>/index.html`.
- Comments: none unless the reason is not obvious from the code. Explain why, never what.

## Tests

| Layer | Tool | Required for |
| --- | --- | --- |
| Unit | Vitest (`pnpm test`) | Pure logic: security headers, license allowlist |
| End to end | Playwright (`pnpm test:e2e`) | Every user path: converting each accepted format, an unsupported file, the PT-BR logo page, accessibility |

- A bug fix comes with a test that fails without the fix.
- Coverage thresholds apply only to the folders where a number means something. A project-wide number rewards testing easy code.
- A leftover `.only` (or the equivalent) fails the run in CI.

## Accessibility

Target: WCAG 2.1 AA (Q-005). `e2e/a11y.e2e.ts` runs axe (`@axe-core/playwright`) with the `wcag2a`, `wcag2aa`, `wcag21a` and `wcag21aa` tags on the home page and every SEO page; any violation fails CI. By hand, before merging a PR that releases: keyboard-only upload and download, and a screen reader pass over the result region. Automated checks do not cover everything, so the manual pass stays.

## Performance

`pnpm size` (size-limit, brotli) runs in CI with two budgets: initial JS 70 kB and all JS 200 kB, set in `package.json`. The WASM binary is served separately with immutable caching and is not in those numbers. A budget sits just above the measured size, so growth is a decision, not drift. Raising a budget is the owner's decision and gets logged.

## Supported platforms

| Where | What runs |
| --- | --- |
| Every PR | Chromium end to end; Firefox and WebKit end to end; Vercel preview |
| `main` | The same checks, then the production deploy on Vercel |
| By hand, before merging a PR that releases | Convert one real logo in the desktop browsers and on a phone, then open the SVG in an editor and zoom the curves |

## Errors and user messages

- Every failure a user can cause or hit ends in a visible message that says what happened and what to do next.
- No stack traces, error codes or internal names in a message.
- Errors are not swallowed: catch where you can act, otherwise let them propagate. An empty `catch` is a bug.

## Definition of Done

A change is done when:

1. The project's checks pass locally.
2. New behavior has tests; a bug fix has a regression test.
3. No new dependency without an accepted issue. A new dependency has an allowed license, no known high-severity advisory, and a reason to exist.
4. The README and `docs/` are updated if behavior, setup or a public promise changed.
5. The PR title follows Conventional Commits and the PR does one thing.

## Conventions

- **Branches:** `type/short-description`, using the Conventional Commits type.
- **Commits:** anything inside a branch. The history on `main` is the PR titles.
- **PR title:** [Conventional Commits](https://www.conventionalcommits.org/), `type: description`, imperative, lowercase, no period. It becomes the squash commit and the changelog line.
- **Merging:** squash merge only. Never edit `CHANGELOG.md` or the version by hand; release-please does it from the titles.
- **Dependencies:** a frozen lockfile in CI. New versions younger than 7 days are refused where the package manager supports it. No dependency runs install scripts unless someone reviewed it.

## CI

| Job | Runs on | What it does |
| --- | --- | --- |
| `ci / Verify` | Every PR and `main` | `pnpm check`, `pnpm test`, `pnpm build`, `pnpm ci:extra` (Astro check, inline check, `test:coverage`, `scripts/check-dist.mjs`, `size`, `pnpm audit --audit-level=high`, `scripts/check-licenses.mjs`), then `pnpm test:e2e` on Chromium, Firefox and WebKit |
| Release | `main` | release-please opens the release PR; the same checks run on it; it is merged and published to npm |
| PR title | Every PR | Conventional Commits check |

The CI workflows have read-only permissions (`release.yml` also has the write permissions it needs to merge the release PR and publish), pin every action to a full commit SHA and do not persist credentials. `.github/workflows/security.yml` runs zizmor on any PR that touches a workflow.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html`, `<route>/index.html` | The home page and each flat static SEO page; each mounts the converter |
| `src/react/svg-editor.tsx` | The upload, preview and download UI, a self-contained React component with EN and PT-BR strings chosen by its `lang` prop |
| `src/react/inkvec.ts`, `src/react/trace-worker.ts` | Tracing with the Inkvec WASM module in a Web Worker |
| `src/core/` | The engine (`@mcpic/svgify`): Inkvec behind plain data, no DOM; `pnpm build:core` writes `dist-core/` |
| `src/mcp/` | The MCP tool definitions (`@mcpic/svgify/mcp`): Node allowed, no React |
| `src/vendor/` | The vendored Inkvec build |
| `security-headers.ts` | Pure logic for the headers that `vercel.json` applies |
| `scripts/` | `check-dist.mjs`, `check-licenses.mjs`, repo setup helpers |
| `e2e/` | Playwright specs and image fixtures |
| `public/` | `sitemap.xml`, `robots.txt` and static assets |
| `docs/` | Product docs, quality bar, hosting, tooling, lessons |
