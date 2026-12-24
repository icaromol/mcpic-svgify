# Backlog

Single source of truth for work items. Statuses, priority and size are defined in `.local/.claude/skills/pm/SKILL.md` (local only, not in the repository). Current iteration and log live in [status.md](status.md); decisions in [decisions.md](decisions.md).

Last synced with the code: 2026-12-14. `Review` items name their branch or PR; everything else refers to `main`.

IDs use the `SVG` prefix. IDs are permanent: never renumber or reuse one.

## Milestone v1

What the README describes: convert PNG and JPG logos to editable SVG in the browser, no upload, no account, no watermark. **Shipped as v1.0.0 on 2026-12-05.** Every `Must` item below is `Done`; the open work is post-v1 hardening and go-public risk, not v1 scope.

Progress: v1 `Must` 5 of 5 done. Post-v1: `SVG-6` done; open work is `SVG-60`, `SVG-61` and `SVG-64` to `SVG-70` (found by the SVG-6 pass and the first MCP host run) and `SVG-14` (`Could`, blocked).

Statuses: `Idea`, `Ready`, `In progress`, `Review`, `Done`, `Blocked`, `Later`. Priority: `Must`, `Should`, `Could`. Size: `S`, `M`, `L` (split an `L` before it becomes `Ready`).

### E1. Foundation and v1

| ID | Item | Area | Priority | Size | Status | Depends on | Evidence | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SVG-1 | Inkvec WASM end-to-end conversion page: upload, trace in a Web Worker, side-by-side preview, node count, download | app | Must | L | Done | | commit `fccab01`; `src/main.ts`, `src/inkvec.ts`, `src/trace-worker.ts`, `src/vendor/inkvec/` | dev lane |
| SVG-2 | SEO landing pages `/png-to-svg`, `/vectorize-logo`, `/svg-converter`, `/image-to-svg`, `/vs/pngtosvg` plus `public/robots.txt` and `public/sitemap.xml` | app/marketing | Must | M | Done | SVG-1 | PR #3, squash `5b8d83f` (merged 2026-12-05); pages present on `origin/main` | dev + marketing lanes |
| SVG-3 | Release v1.0.0 through release-please | ops | Must | S | Done | SVG-1, SVG-2 | PR #4 merged; `gh release list` shows `v1.0.0` published 2026-12-05T18:46Z | git owner |
| SVG-5 | Deploy to Vercel and verify production | ops | Must | S | Done | SVG-1 | `curl https://svgify-two.vercel.app/` returns 200 with the CSP header; `/png-to-svg` 200; `/assets/inkvec_wasm_bg-*.wasm` 200 `application/wasm` | Ícaro (hosting) + dev |
| SVG-4 | Rebuild the real backlog, status and decisions from shipped state | pm | Must | S | Done | | commit `56a22b7`, merged in PR #5 squash `f6b8bcc` | pm |

## Post-v1 hardening

Not part of the v1 scope cut. Ordered by risk: private-data leakage first, then reproducibility, then the rest.

| ID | Item | Area | Priority | Size | Status | Depends on | Evidence | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SVG-6 | Go-public verification pass: gitleaks over full history, search tree and history for private e-mail/tokens/`.env`, audit README claims against code | security | Must | M | Done |  | Re-run on 2026-12-14 with Paperclip agents on `c460fba`: gitleaks over 72 commits and all refs clean, no sensitive files, only noreply author e-mails; reports in Paperclip SVG-55, SVG-56, SVG-57. The one false claim (no tracking, no analytics, while `@vercel/analytics` is on) was fixed in the PR that closes this item; `docs/go-public-checklist.md` boxes are still not ticked | Ícaro + git owner |
| SVG-13 | Commit `.coderabbit.yaml`; sync local `main` with `origin/main` | ops | Should | S | Done | | PR #5 squash `f6b8bcc` tracks `.coderabbit.yaml`; `git status` clean and `main...origin/main` in sync (2026-12-07) | git owner |
| SVG-9 | Fix coverage config: `vite.config.ts` points coverage at `src/core/**`, which does not exist; add unit tests for pure logic or point it at real code | quality | Should | S | Done |  | `vite.config.ts` coverage now includes `src/security-headers.ts`, `scripts/spdx-allowed.mjs`, `mcp/protocol.ts`, `mcp/tools.ts`; 58 tests pass; PR #8 | quality lane |
| SVG-7 | Add an e2e test for the conversion path (upload PNG, preview appears, download enabled) | quality | Should | M | Done | SVG-1 | `e2e/convert.spec.ts` (download, previews, replace, errors, drop, paste, pt-BR, privacy); formats in `e2e/formats.spec.ts`. Large-result warning (>500 nodes) not covered, needs a fixture | quality lane |
| SVG-10 | Fill template placeholders in `docs/quality.md`, `docs/tooling.md`, `docs/hosting.md` and `CONTRIBUTING.md` (Setup, non-goals) | docs | Should | M | Done |  | No "Fill in" placeholders left in `docs/quality.md`, `docs/tooling.md`, `docs/hosting.md`, `CONTRIBUTING.md`; PR #8 | quality lane |
| SVG-8 | Add an automated accessibility check (axe) on the home page and the SEO pages | quality | Should | S | Done | SVG-2 | `e2e/a11y.spec.ts` runs axe on the home page and the SEO pages; PR #8 | quality lane |
| SVG-11 | Sync README and status with the v1.0.0 release | docs | Should | S | Done | SVG-3 | `README.md` line 5 reads "v1.0.0, live at https://svgify-two.vercel.app"; changed in PR #5 squash `f6b8bcc` | pm |
| SVG-12 | Set repository description, topics and social preview | ops/public | Should | S | Done | | `gh repo view --json description,repositoryTopics` returns empty description and null topics | Ícaro |
| SVG-14 | Buy `svgify.app`, point DNS, update canonical/sitemap/robots from `open-svgify.vercel.app` | ops/public | Could | S | Blocked | SVG-5 | `.local/docs/PROXIMOS-PASSOS.md` (local only) step 4; `public/sitemap.xml` uses `open-svgify.vercel.app` | Ícaro |
| SVG-58 | Protect `main`: require a pull request and the CI checks, block force push and deletion (GitHub ruleset) | security | Should | S | Done | SVG-6 | Ruleset `protect-main` (active, id 29492931) created 2026-12-14: no deletion, no force push, pull request required (0 approvals), checks `Verify`, `E2E (Chromium)`, `Conventional Commits title`; `gh api repos/icaromol/svgify/rules/branches/main` lists the four rules | Ícaro (repo settings) |
| SVG-59 | Check in GitHub and Vercel settings what the API cannot show: secret scanning and push protection, fork-PR workflow approval, CodeQL, Vercel sensitive env vars and deploy protection | security | Should | S | Done | SVG-6 | Read back with `gh api` on 2026-12-14: secret scanning, push protection and Dependabot security updates are enabled. Fork-PR approval, Actions default permissions and the Vercel settings cannot be read by API; Ícaro reports he checked them | Ícaro |
| SVG-60 | Strip build paths (`/home/icaro/.cargo/...`) from the vendored `inkvec_wasm_bg.wasm` | security | Could | S | Idea | | `strings src/vendor/inkvec/inkvec_wasm_bg.wasm` shows crate paths with the local username; shipped to every visitor | dev lane |
| SVG-61 | Add a dependency-review workflow for pull requests | security | Could | S | Idea | | no `dependency-review` or scorecard workflow in `.github/workflows/`; Dependabot and `pnpm audit` already run | dev lane |
| SVG-62 | MCP server: try it in a real MCP host | product | Later | M | Done | | Claude Code 2.1.345 called `svgify_trace` on 2026-12-14: 99 nodes, same as the page; overwrite refusal and relative-path error came back verbatim. Spec open question 2 | Ícaro |
| SVG-63 | MCP: let the caller leave the SVG out of the reply (`include_svg: false`), since a 2.3 KB SVG already goes into the model's context on every call | product | Could | S | Done | SVG-62 | `include_svg: false` leaves the SVG out of the reply; unit test covers both cases; `mcp/README.md` documents it | dev lane |
| SVG-64 | MCP: try Claude Desktop and Cursor, and put a working config snippet per host in `mcp/README.md` | product | Should | S | Ready | SVG-62 | spec open question 2; only Claude Code tried | Ícaro |
| SVG-65 | MCP: decide on publishing. An npm package needs a build to JS, a name, and the Apache-2.0 notice for the bundled engine | product | Later | M | Later | SVG-64 | spec open question 1; run from a checkout today | Ícaro |
| SVG-66 | MCP: research discovery (directories, registries) with sources, and define "best for agents" as tasks, time to result and success rate | product | Later | M | Later | SVG-64 | spec open questions 4 and 5 | Ícaro |
| SVG-67 | MCP: a second tool (node count without writing a file) and a remote server. Only on real demand; a remote server needs its own privacy statement first | product | Later | L | Later | SVG-65 | spec open questions 3 and 6 | Ícaro |
| SVG-68 | `CODE_OF_CONDUCT.md` reports go to a GitHub noreply address, which cannot receive mail; use a real contact or GitHub's reporting route | security | Should | S | Ready | | line 49 of `CODE_OF_CONDUCT.md`; found while ticking the go-public checklist | Ícaro |
| SVG-69 | Turn on CodeQL default setup (the checklist step 5); `code-scanning/default-setup` returns `not-configured` | security | Could | S | Idea | | `gh api repos/icaromol/svgify/code-scanning/default-setup` | Ícaro |
| SVG-70 | Three to five good first issues (checklist step 8); there are none | community | Could | S | Idea | | `gh issue list --label "good first issue"` returns 0 | Ícaro |

## Later (post-v1, unscheduled)

Moving any of these into a milestone needs the owner's yes.

| ID | Item | Type | Status | Evidence | Owner |
| --- | --- | --- | --- | --- | --- |
| SVG-15 | Decide post-60-day scope: batch, API or accounts | product | Later | `.local/docs/PROXIMOS-PASSOS.md` (local only) risk section ("if in 60 days nobody asks for batch or API, the answer is no") | Ícaro |

Next free ID: `SVG-71`. Paperclip already numbers its own tasks up to SVG-57, so these IDs continue from there.

---

## Item details

Only items that are `Ready` or `In progress` need full detail here. Others get it when groomed. Each detail block has the user story, acceptance criteria as checkboxes, size and dependencies.

### SVG-4 — Rebuild the real backlog, status and decisions

As the coordinator, I want a real, evidence-backed backlog so I can order work without guessing.

- [x] `backlog.md`, `status.md` and `decisions.md` contain no template placeholders.
- [x] Every item has an ID, area, priority, size, status, dependencies and evidence.
- [x] The three files are committed to `main` (`56a22b7`, PR #5 squash `f6b8bcc`).
