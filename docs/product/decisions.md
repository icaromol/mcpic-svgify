# Decisions

Newest first. Each decision says what was decided, why, who decided and what it affects. Scope decisions are the owner's. IDs are permanent: never reuse one, and never renumber.

## Open questions

Each question carries a recommendation and the default in force, so work doesn't wait on an answer. The owner overrides by saying so; no reply needed to keep the default. The default is never a scope cut.

### Q-001 — Custom domain now or later?

Default in force: **stay on `open-svgify.vercel.app`** until the conversion-path e2e passes and the SEO pages are indexed; then buy `svgify.app` and update canonical, sitemap and robots in one change.

Options: buy and point `svgify.app` now, or keep the Vercel URL.

Recommendation: keep the Vercel URL for now. It does not block ranking (page architecture does, not the domain), and the domain purchase is an outward-facing cost that should follow a working, tested path. Tracked as SVG-14.

### Q-002 — Post-60-day scope: batch, API or accounts?

Default in force: **no** batch, API or accounts. Keep the single-file, no-account converter until there are 60 days of demand data.

Options: add batch/API/accounts after 60 days, or keep the product single-file.

Recommendation: keep it single-file unless users ask. `.local/docs/PROXIMOS-PASSOS.md` (local only) already sets the test: if in 60 days nobody asks for batch or API, the answer is no. Revisit on 2027-02-03. Tracked as SVG-15.

### Q-003 — Run the go-public verification now?

Default in force: **yes**, run it before the next push. The repository is already public, so the risk is live.

Options: run gitleaks over full history and the private-data search now, or defer.

Recommendation: run it now. A leaked private e-mail or token in history is permanent once the repo is public, and removing it means rewriting history. Tracked as SVG-6.

### Q-004 — Where does unit coverage apply?

Default in force: **point coverage at real directories** (`src/`) and test pure logic; do not chase a project-wide number.

Options: keep the current `src/core/**` include (which matches no file), or point it at `src/` and add tests.

Recommendation: fix the include and add tests for the pure helpers. The current config enforces thresholds on a folder that does not exist, so it silently passes. Tracked as SVG-9.

### Q-005 — Accessibility target

Default in force: **WCAG 2.1 AA**, checked automatically with axe on the home page and every SEO page.

Options: AA with automated checks, or manual-only review.

Recommendation: AA with axe, because `@axe-core/playwright` is already a dependency and the pages are static. Tracked as SVG-8.

## Decisions

### D-007 — Initial JS budget raised from 50 kB to 70 kB (2026-12-24)

**Decision:** the initial JavaScript budget is 70 kB brotli, and the editor stays on React. The all-JavaScript budget stays at 200 kB.
**Why:** the editor is a self-contained React component, and `react` plus `react-dom` take the initial JavaScript to 63 kB. Preact through a build alias would have kept the 50 kB budget, but the site would then run a different library from the one mcpic-web uses.
**Decided by:** the owner.
**Affects:** `package.json`, `docs/quality.md`, `README.md`, `docs/hosting.md`.

### D-006 — Svgify mark: proposal A, black and white only (2026-12-07)

**Decision:** the Svgify mark is proposal A in `brand/proposals/`: blocks of grey pixels that resolve into one clean vector stroke, drawn on the same grid language as Blur My Image. Black on light, white on dark, never colored.
**Why:** it says what the product does (pixels become a vector) and reads as the sibling of Blur My Image without copying its logo.
**Decided by:** the design agent (SVG-20), **pending the maintainer's approval**. Proposal B is kept for comparison. Swapping means re-running `brand/scripts/build-logos.mjs` with the other proposal.
**Affects:** SVG-20 to SVG-30.

### D-005 — release-please, Conventional Commits, squash merge (2026-12-05)

**Decision:** versions and the changelog come from Conventional Commit PR titles through release-please; merge is squash-only.
**Why:** one line per change on `main`, no hand-edited versions.
**Decided by:** the maintainer, evidenced by the shipped setup (not a new decision).
**Affects:** every PR; SVG-3.

### D-004 — SEO pages as flat static HTML (2026-12-05)

**Decision:** each SEO route is its own static `index.html` that mounts the shared converter through `mountConverter`; no SPA router.
**Why:** static pages are indexable and keep the CSP simple.
**Decided by:** the maintainer, evidenced by PR #3 and `src/converter.ts`.
**Affects:** SVG-2, SVG-7, SVG-8.

### D-003 — Host on Vercel at `svgify-two.vercel.app` (2026-12-05)

**Decision:** deploy the static Vite build on Vercel; canonical, sitemap and robots point at `svgify-two.vercel.app` until a custom domain is bought.
**Why:** static output, WASM served as `application/wasm` with immutable caching, CSP applied from `vercel.json`.
**Decided by:** the maintainer, evidenced by `vercel.json`, `public/sitemap.xml` and the live deployment.
**Affects:** SVG-5, SVG-14; Q-001.

**Update (2026-12-13):** the Vercel project was renamed; production is now `open-svgify.vercel.app`. Canonical, sitemap and robots point there. `svgify-two.vercel.app` redirects.

### D-002 — Browser-only, no backend (2026-12-04)

**Decision:** v1 runs entirely in the browser: no upload, no account, no watermark, no server.
**Why:** privacy is the product promise; the CSP keeps `connect-src 'self'`.
**Decided by:** the maintainer, evidenced by `README.md`, `index.html` and `vercel.json`.
**Affects:** SVG-1, SVG-5; Q-002.

### D-001 — Trace with Inkvec WASM in a Web Worker (2026-12-04)

**Decision:** use Inkvec (Apache-2.0), vendored as WASM, run in a Web Worker so tracing does not block the UI.
**Why:** it fits geometric primitives, so a clean logo becomes dozens of editable nodes instead of thousands.
**Decided by:** the maintainer, evidenced by commit `fccab01`, `src/vendor/inkvec/LICENSE` and `src/trace-worker.ts`.
**Affects:** SVG-1, SVG-7.
