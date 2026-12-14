# Status

Updated: 2026-12-14

## Milestone: v1

**Shipped.** v1 `Must` 5 of 5 done. Post-v1 `Must` items: none open (`SVG-6` done on 2026-12-14). Full list in [backlog.md](backlog.md).

v1.0.0 is released and live at https://open-svgify.vercel.app. The remaining work is post-v1 hardening and go-public risk, not v1 scope.

## Now

**Iteration goal (2026-12-14):** try the MCP prototype in more hosts and close the small go-public gaps.

| ID | Item | Owner | Status |
| --- | --- | --- | --- |
| SVG-64 | MCP in Claude Desktop and Cursor, config per host | Ícaro | Ready |
| SVG-68 | Code of conduct contact is a noreply address | Ícaro | Ready |

## Next

1. **SVG-60, 61, 69** — WASM build paths, dependency-review and scorecard, CodeQL.
2. **SVG-63** — MCP `include_svg` option.
3. **SVG-70** — good first issues.
4. **SVG-14** — `svgify.app` domain (blocked on Ícaro).

## Blocked / waiting on the owner

Only items that block something. Questions with a default in force are in [decisions.md](decisions.md) and don't wait.

- **SVG-14** (buy `svgify.app`, point DNS, update canonical/sitemap/robots) waits on Ícaro's purchase and DNS. Default in force: stay on `open-svgify.vercel.app`.
- **SVG-12** (repository description, topics, social preview) waits on Ícaro because it is public metadata.
- **SVG-6** needs Ícaro for the GitHub account and the private-data judgment; the default is to run it before the next push.

## Log

Newest first. Dates are absolute. Say what was read back or verified versus what was reported by someone else.

### 2026-12-14

- Re-ran SVG-6 with Paperclip agents (Paperclip SVG-55, SVG-56, SVG-57) on `c460fba`. Verified by Ícaro's session, not only reported: `gitleaks detect --log-opts=--all` found no leaks in 72 commits; `grep` showed three false public claims in `index.html` (lines 78, 101, 272) while `src/main.ts` calls `inject()` from `@vercel/analytics`; `strings` on the vendored WASM shows build paths with the local username.
- Fixed the three claims (the page now says it counts page views with Vercel Web Analytics, without cookies) and the local path in `CLAUDE.md`. Added `SVG-58` to `SVG-62` for the rest.
- The reviewer agent (opencode, `deepseek-v4-pro`) grew to about 6.5 GB and took down the Paperclip server; it is paused. The review was redone by the coordinator.
- Turned on private vulnerability reporting (it was off, while `SECURITY.md` points to it) and added linear history to the `protect-main` ruleset. Ticked the go-public checklist items that were read back. Tried the MCP server in Claude Code 2.1.345: it works (SVG-62).
- Merged PR #31 (copy fix and backlog sync). Created ruleset `protect-main` on `main` (SVG-58) and confirmed secret scanning, push protection and Dependabot security updates are on (SVG-59). Moved the Paperclip provider key out of the repo folder and `.bashrc`; it now lives only in `~/.paperclip/server.env`.
- Merged PR #29 (use cases, result figures, local MCP prototype).

### 2026-12-05

- Verified live: `https://open-svgify.vercel.app/` returns 200 with the CSP header, `/png-to-svg` returns 200, and `/assets/inkvec_wasm_bg-*.wasm` returns 200 `application/wasm` (curl).
- Verified release: `gh release list` shows `v1.0.0` published 2026-12-05T18:46Z; PR #4 merged.
- Verified merge: PR #3 squash `5b8d83f` is on `origin/main`; the five SEO pages and `public/sitemap.xml` exist there.
- Verified repo state: `gh repo view` shows visibility PUBLIC, empty description, null topics. Local `main` is behind `origin/main` and `.coderabbit.yaml` is uncommitted.
- Rebuilt `backlog.md`, `status.md` and `decisions.md` from the shipped state; removed the template boilerplate.
