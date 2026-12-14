# Backlog

Single source of truth for work items. Statuses, priority and size are defined in `.claude/skills/pm/SKILL.md`. Current iteration and log live in [status.md](status.md); decisions in [decisions.md](decisions.md).

Last synced with the code: 2026-12-10. `Review` items name their branch or PR; everything else refers to `main`.

IDs use the `SVG` prefix. IDs are permanent: never renumber or reuse one.

## Milestone v1

What the README describes: convert PNG and JPG logos to editable SVG in the browser, no upload, no account, no watermark. **Shipped as v1.0.0 on 2026-12-05.** Every `Must` item below is `Done`; the open work is post-v1 hardening and go-public risk, not v1 scope.

Progress: v1 `Must` 5 of 5 done. Post-v1: `SVG-6` (`Must`) open, `SVG-14` (`Could`) blocked, the rest `Should`/`Later`.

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
| SVG-6 | Go-public verification pass: gitleaks over full history, search tree and history for private e-mail/tokens/`.env`, audit README claims against code | security | Must | M | Open | | repo is already PUBLIC (`gh repo view`); `docs/go-public-checklist.md` boxes unchecked | Ícaro + git owner |
| SVG-13 | Commit `.coderabbit.yaml`; sync local `main` with `origin/main` | ops | Should | S | Done | | PR #5 squash `f6b8bcc` tracks `.coderabbit.yaml`; `git status` clean and `main...origin/main` in sync (2026-12-07) | git owner |
| SVG-9 | Fix coverage config: `vite.config.ts` points coverage at `src/core/**`, which does not exist; add unit tests for pure logic or point it at real code | quality | Should | S | Open | | `vite.config.ts` `coverage.include: ["src/core/**"]`; no `src/**/*.test.ts` exists | quality lane |
| SVG-7 | Add an e2e test for the conversion path (upload PNG, preview appears, download enabled) | quality | Should | M | Done | SVG-1 | `e2e/convert.spec.ts` (download, previews, replace, errors, drop, paste, pt-BR, privacy); formats in `e2e/formats.spec.ts`. Large-result warning (>500 nodes) not covered, needs a fixture | quality lane |
| SVG-10 | Fill template placeholders in `docs/quality.md`, `docs/tooling.md`, `docs/hosting.md` and `CONTRIBUTING.md` (Setup, non-goals) | docs | Should | M | Open | | files still contain "Fill in", empty tables and placeholder text | quality lane |
| SVG-8 | Add an automated accessibility check (axe) on the home page and the SEO pages | quality | Should | S | Open | SVG-2 | `@axe-core/playwright` is a devDependency; no test imports it | quality lane |
| SVG-11 | Sync README and status with the v1.0.0 release | docs | Should | S | Done | SVG-3 | `README.md` line 5 reads "v1.0.0, live at https://svgify-two.vercel.app"; changed in PR #5 squash `f6b8bcc` | pm |
| SVG-12 | Set repository description, topics and social preview | ops/public | Should | S | Done | | `gh repo view --json description,repositoryTopics` returns empty description and null topics | Ícaro |
| SVG-14 | Buy `svgify.app`, point DNS, update canonical/sitemap/robots from `open-svgify.vercel.app` | ops/public | Could | S | Blocked | SVG-5 | `docs/PROXIMOS-PASSOS.md` step 4; `public/sitemap.xml` uses `open-svgify.vercel.app` | Ícaro |

## Later (post-v1, unscheduled)

Moving any of these into a milestone needs the owner's yes.

| ID | Item | Type | Status | Evidence | Owner |
| --- | --- | --- | --- | --- | --- |
| SVG-15 | Decide post-60-day scope: batch, API or accounts | product | Later | `docs/PROXIMOS-PASSOS.md` risk section ("if in 60 days nobody asks for batch or API, the answer is no") | Ícaro |

Next free ID: `SVG-16`.

---

## Item details

Only items that are `Ready` or `In progress` need full detail here. Others get it when groomed. Each detail block has the user story, acceptance criteria as checkboxes, size and dependencies.

### SVG-4 — Rebuild the real backlog, status and decisions

As the coordinator, I want a real, evidence-backed backlog so I can order work without guessing.

- [x] `backlog.md`, `status.md` and `decisions.md` contain no template placeholders.
- [x] Every item has an ID, area, priority, size, status, dependencies and evidence.
- [x] The three files are committed to `main` (`56a22b7`, PR #5 squash `f6b8bcc`).
