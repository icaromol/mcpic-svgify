# Contributing

Thanks for helping. This project has one maintainer, so a small, focused pull request that fits the scope below gets reviewed fastest. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Scope

Svgify: convert PNG, JPG, WEBP, GIF, BMP and AVIF images into clean, editable SVG entirely in your browser. No upload, no account, no watermark.

A change belongs here if it serves that purpose.

**Non-goals:** a backend or any server-side processing, accounts, cookies, analytics or telemetry, watermarks, paid tiers, and vectorizing photos with gradients (the engine is built for flat logos). Batch, API and accounts are on hold until demand shows up (SVG-15).

**Promises a change must keep:** nothing is uploaded (the CSP keeps `connect-src 'self'`), no third-party requests, the initial JS stays inside the size budget, and every accepted format is covered by an end to end test.

## When to open an issue first

| Your change | Open an issue first? |
| --- | --- |
| Typo, broken link, small docs fix | No, send the PR |
| Bug fix | No if the fix is obvious and small. Otherwise yes, with the steps to reproduce |
| New feature, new option, new input or output format | Yes, and wait for the `accepted` label |
| Change to a default setting or a public behavior | Yes |
| Anything touching security or privacy behavior | Yes. For a vulnerability, use the [private report](SECURITY.md) instead |
| New dependency, or a change to the architecture | Yes. Architecture decisions are discussed in the issue and recorded in `docs/` |

A feature pull request with no accepted issue will probably be closed, and the time you spent is the real cost of that. Ask first.

## Setup

Needs Node 26 or newer and pnpm 12 (`packageManager` in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| Command | What it does |
| --- | --- |
| `pnpm check` | Biome (warnings are errors) and the TypeScript build |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:coverage` | Unit tests with the coverage thresholds CI enforces |
| `pnpm build` | The production build into `dist/` |
| `pnpm build:core` | The package (`@mcpic/svgify` and `@mcpic/svgify/mcp`) into `dist-core/` |
| `pnpm test:e2e` | Playwright on Chromium; builds and serves the site first (run `pnpm exec playwright install chromium` once). With `CI` set it runs all three browsers |
| `pnpm test:e2e:all` | Playwright on Chromium, Firefox and WebKit |
| `pnpm size` | The bundle budgets, run after a build |
| `pnpm ci:extra` | The other checks CI runs after `pnpm build` |

Run the checks before you push.

## Branches

Branch from `main`, one branch per change, named after the Conventional Commits type: `feat/short-name`, `fix/short-name`, `docs/short-name`. From a fork, the same names apply.

## Commits and pull requests

The repository uses **squash merge only**. The **pull request title** becomes the commit on `main`, so that is the one line that has to be right. It follows [Conventional Commits](https://www.conventionalcommits.org/): `type: short description` in the imperative, lowercase, no period. Commits inside your branch can say anything.

[release-please](https://github.com/googleapis/release-please) reads those titles on `main` to pick the next version and write the changelog, so you never edit `CHANGELOG.md` or the version by hand. release-please opens a release pull request with the next version and the changelog. The release workflow then verifies that pull request, merges it and publishes to npm, with no manual approval: merging a `feat`, `fix`, `perf`, `revert` or breaking change ends in a publish.

| Type | Use it for | Effect on the release |
| --- | --- | --- |
| `feat` | A user-visible capability | Minor bump. Listed under Features |
| `fix` | A bug fix, including `fix(deps)` for dependency bumps that close a vulnerability | Patch bump. Listed under Bug Fixes |
| `perf` | Same output, faster or lighter | Patch bump. Listed under Performance Improvements |
| `revert` | Undoing an earlier change | Patch bump. Listed under Reverts |
| `docs`, `refactor`, `test`, `build`, `ci`, `chore`, `style` | No change a user can see | No release on their own, not in the changelog |
| Any type with `!` (`feat!:`) or a `BREAKING CHANGE:` footer | A change to the public surface | Minor bump while the version is below 1.0.0, major after |

Define the public surface here: what a breaking change means for this project.

In the PR description say what changed and why, link the issue, and tick the template's checklist. Keep one change per PR, even when two fixes touch the same file.

## Reporting bugs

Use the bug form. The most useful report has the steps, the version, and your environment. **Do not attach files with private data**, and do not paste private URLs: reproduce with public or synthetic data, or describe the file. Anything attached to a public issue is public. Reports that need more information get the `needs-info` label and are closed after 14 days without an answer.

Security problems go to the [private report](SECURITY.md), never to a public issue.

## Licensing

The project is [AGPL-3.0-or-later](LICENSE). Outside contributions are not being accepted during the refactor.

## How decisions are made

The maintainer decides, in public, in the issue or PR. Write the criteria here, in order. A typical order: does it keep the project's promises, does it fit the scope, what does it cost to maintain, how common is the need.

Architecture decisions start as an issue, and the result is written down in `docs/`. Saying no is part of keeping a one-person project alive; a closed issue labeled `out-of-scope` is not a judgment of your idea.

Issues and pull requests get a first reply within 7 days. Triage happens weekly.

## You answer for your contribution

Use whatever tools you like. You answer for every line you submit: you have read it, you can explain it, you ran it, and you have the right to license it. A pull request that cannot be explained by its author will be closed.
