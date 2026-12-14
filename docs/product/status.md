# Status

Updated: 2026-12-07

## Milestone: v1

**Shipped.** v1 `Must` 5 of 5 done · 0 in review · 0 in progress · 0 ready · 1 blocked (`SVG-14`). Post-v1 `Must` still open: `SVG-6`. Full list in [backlog.md](backlog.md).

v1.0.0 is released and live at https://open-svgify.vercel.app. The remaining work is post-v1 hardening and go-public risk, not v1 scope.

## Now

**Iteration goal (2026-12-05 → 2026-12-12):** close the go-public risk and the reproducibility gaps before driving traffic to the released site.

| ID | Item | Owner | Status |
| --- | --- | --- | --- |
| SVG-6 | Go-public verification pass (gitleaks, private-data search, claims audit) | Ícaro + git owner | Open |
| SVG-9 | Fix coverage config and add unit tests for pure logic | quality lane | Open |
| SVG-7 | E2E test for the conversion path | quality lane | Open |
| SVG-10 | Fill doc placeholders (`quality.md`, `tooling.md`, `hosting.md`, `CONTRIBUTING.md`) | quality lane | Open |

## Next

In order. Build order, not a scope cut. Risk first: private-data leakage, then reproducibility, then the rest.

1. **SVG-6** — go-public verification. The repo is already public; run gitleaks over full history and search for private data before the next push. Needs Ícaro for the account and private-data judgment.
2. **SVG-13** — commit `.coderabbit.yaml` and sync local `main` with `origin/main`. Small, unblocks every later commit.
3. **SVG-9** — fix the coverage config (`src/core/**` does not exist) and add unit tests for pure logic.
4. **SVG-7** — add the conversion-path e2e test so the Definition of Done has coverage for the user-visible path.
5. **SVG-10** — fill the template placeholders in `quality.md`, `tooling.md`, `hosting.md` and `CONTRIBUTING.md`.
6. **SVG-8** — axe accessibility check on the home and SEO pages.
7. **SVG-11** — sync README with the v1.0.0 release.
8. **SVG-12** — set repository description, topics and social preview (Ícaro).

## Blocked / waiting on the owner

Only items that block something. Questions with a default in force are in [decisions.md](decisions.md) and don't wait.

- **SVG-14** (buy `svgify.app`, point DNS, update canonical/sitemap/robots) waits on Ícaro's purchase and DNS. Default in force: stay on `open-svgify.vercel.app`.
- **SVG-12** (repository description, topics, social preview) waits on Ícaro because it is public metadata.
- **SVG-6** needs Ícaro for the GitHub account and the private-data judgment; the default is to run it before the next push.

## Log

Newest first. Dates are absolute. Say what was read back or verified versus what was reported by someone else.

### 2026-12-05

- Verified live: `https://open-svgify.vercel.app/` returns 200 with the CSP header, `/png-to-svg` returns 200, and `/assets/inkvec_wasm_bg-*.wasm` returns 200 `application/wasm` (curl).
- Verified release: `gh release list` shows `v1.0.0` published 2026-12-05T18:46Z; PR #4 merged.
- Verified merge: PR #3 squash `5b8d83f` is on `origin/main`; the five SEO pages and `public/sitemap.xml` exist there.
- Verified repo state: `gh repo view` shows visibility PUBLIC, empty description, null topics. Local `main` is behind `origin/main` and `.coderabbit.yaml` is uncommitted.
- Rebuilt `backlog.md`, `status.md` and `decisions.md` from the shipped state; removed the template boilerplate.
