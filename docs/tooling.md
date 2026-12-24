# Tooling and MCP servers

What Claude Code can reach from this project, what each connection is for and what is off limits. Record the date each row was checked.

## Project-level (committed)

| Server | Where it's declared | Used for | Guardrail |
| --- | --- | --- | --- |
| **Buffer** (`https://mcp.buffer.com/mcp`, HTTP) | `.mcp.json` | The `social-publisher` agent (local only) creates social posts as drafts and lists what is waiting for approval | The hook `.local/.claude/hooks/buffer-draft-only.mjs` (local only, not active from a clone) blocks `create_post` and `edit_post` unless `saveToDraft` is true and the mode is not `shareNow` or `shareNext`. Nothing publishes without the owner approving it in Buffer |

Remove the row and `.mcp.json` if the project has no marketing.

## Account-level (not in the repo)

These come from the owner's account and plugins, so another machine or contributor will not have them.

| Server | State | Used for | Notes |
| --- | --- | --- | --- |
| None recorded | Checked 2026-12-07 | - | Nothing from the owner's account is needed to build, test or deploy this project |

Creating or changing anything on a hosting provider needs the owner's go. Read-only checks are fine. Team and project ids are not recorded here: this file goes public with the repo.

## Rules for any MCP call

- No file name, user content or personal detail goes to an outside service.
- The maintainer's e-mail and hosting team identifiers stay out of repo files and out of external requests.
- Anything public or outward-facing (a post, a deploy, a domain purchase) waits for the owner's approval.
- Do not authenticate a server without a task that needs it.

## Astro (all pages)

Every page is built by Astro (`astro/`, pinned to an exact version). `pnpm build` is `astro build`, which writes straight into `dist/`: Vite no longer builds any page and only serves `pnpm preview` and runs Vitest. Astro will own i18n routing as the site grows, which is why it is here. The Portuguese pages live under `/pt/` as a plain `pages/pt/` folder, not through Astro's `i18n` option: with `build.format: "file"` and `trailingSlash: "never"` the prefix is only a directory, and the built-in option brings its own trailing-slash rule that would fight the rest of the site.

- Two compilers on purpose: the root uses TypeScript 7, `astro/` uses TypeScript 6, because `astro check` does not run on TypeScript 7. Only `astro/package.json` declares TypeScript 6.
- `astro check` (`pnpm check:astro`) is the linter for `.astro` files. Biome does not scan them: it reads the frontmatter wrongly and reports variables used by the template as unused. Everything else stays on Biome.
- Debt, declared: Astro has announced that `astro check` will be discontinued. When it goes, replace it and drop the TypeScript 6 install.
- Never write an inline `<script>` or `<style>` in a `.astro` file. Astro inlines short ones, and the CSP (`script-src 'self'`, `style-src 'self'`) blocks them in production only. `node scripts/check-dist.mjs` fails the build on any inline code in the Astro output, except the JSON-LD data block.
- `licenses.md` is emitted by `vite.build.license` in `astro/astro.config.mjs` and `check-dist` requires it: the MIT licence of the bundled React requires its notice to ship with the build.
- Do not use Astro's `security.csp`: the stricter header from Vercel wins over the `<meta>`, so it adds nothing.
- `astro.config.mjs` sets `build.assets: "assets"` so the `/assets/(.*)` cache rule in `vercel.json` applies, and `cssTarget` to Vite's own default targets, because Astro forces `esnext` and that drops the `-webkit-mask` and `light-dark()` fallbacks.

## Landing pages (data and template)

Each of the ten landing pages is `astro/src/content/<slug>.json` (head fields, hero, footer) plus `astro/src/content/<slug>.html` (the sections), and a short route in `astro/src/pages/<slug>.astro` that feeds both to `landing-layout.astro`. Plain JSON and raw HTML, not Astro content collections: a collection needs a schema and a loader, and ten pages with one shape need neither. The body is raw HTML because the Markdown renderer drops the `ruled`/`band` classes, `aria-labelledby`, `<span>` and `class="use-steps"` that the CSS depends on, and turns `'` into `’` (smartypants).

- **Markdown only where the normalizer says 0.** Convert a body to Markdown only if `node scripts/compare-html.mjs <build-of-main> dist` still prints 0 differences for that page. Otherwise it stays raw HTML. "It looks the same" is not a result.
- **Add a page:** copy a `content/<slug>.json` and `.html` and a route, add the rewrite (`/<slug>` to `/<slug>.html`) in `vercel.json`, add the slug to `PAGES` in `scripts/compare-html.mjs`, and bump the page count in `scripts/check-dist.mjs`. `hreflang` and `jsonLd` are optional: `svg-converter` and `vs/pngtosvg` have no `hreflang` on purpose.
- **New page, other lists:** a new page also goes in `public/sitemap.xml` and in the manual page lists of the e2e specs (`a11y`, `design`, `smoke`, `hreflang`); nothing fails if you forget them.
- **Add a Portuguese page:** the content goes in `astro/src/content/pt/<slug>.{json,html}` and the route in `astro/src/pages/pt/<slug>.astro`. In `vercel.json` add the rewrite `/pt/<slug>` to `/pt/<slug>.html`. Declare the pt-BR `hreflang` on both twins (the English page and the Portuguese one), always pointing at `/pt/<slug>`, never at a URL that answers a 301. Add the pair to `LANGUAGE_PAIRS` in `src/ui/language-select.ts`, the page to `public/sitemap.xml`, and to every manual e2e list: `a11y`, `design`, `smoke`, `hreflang` and `language-select`. If the page replaces a URL that is already indexed, also add a `redirects` entry with `statusCode: 301` (never `permanent`).
- **Compare against main:** check out the `origin/main` commit, `pnpm build` it, then `node scripts/compare-html.mjs <that checkout>/dist dist`. It tokenizes both, sorts attributes, collapses whitespace and compares the body in order. The four Portuguese pages are read from `<slug>.html` in the reference and from `pt/<slug>.html` in `dist`. Before comparing, their old URLs in the reference (`canonical`, `hreflang`, internal links, the JSON-LD `url`) become `/pt/<slug>`, so a candidate that kept an old URL fails. The only other accepted differences are the hashed script and stylesheet names and `crossorigin`. `node scripts/compare-html.selftest.mjs <that checkout>/dist` shows it failing on a changed word, a removed class, another `href`, a missing section and an extra `hreflang`, and on a Portuguese page with a changed word, a canonical without `/pt/`, a pt-BR `hreflang` on the old URL and an internal link that forgot `/pt/`.
- **PT page check:** `python3 scripts/check-pagina-pt.py dist/pt/<slug>.html --slug <slug> --termo "<term>" --gemea <en-slug>`. It is not in CI: run it by hand on the four PT pages. It reads the emitted HTML, so it looks for the `/assets/*.js` bundle where it used to look for `/src/main.ts`.
- **Glyphs:** `brand/scripts/build-glyphs.mjs` rewrites the `<!-- glyph:... -->` blocks in `astro/src/content/pt/converta-logo-pra-svg.html`, `astro/src/content/pt/index.html` and the English home `astro/src/pages/index.astro`. `pnpm glyphs:check` fails on a stale block.
- **Trailing slash:** `/<slug>/` returns 404 in production (measured on `/png-to-svg/`, `/vectorize-logo/`, `/privacy-check/` and `/vs/pngtosvg/`), as it did before the port. The same is expected for `/pt/` and `/pt/<slug>/`, since they are the same kind of rewrite; **to confirm on the Vercel preview**, which is the only proof. `pnpm preview` strips the slash, so the e2e specs that open `/<slug>/` do not see it. No rewrite and no `trailingSlash` key were added, because that would change URLs.
- **Portuguese URLs:** the four Portuguese landings and the Portuguese home are served at `/pt/<slug>` and `/pt`. The old unprefixed Portuguese URLs answer a 301 from the `redirects` block in `vercel.json` (`statusCode: 301`, never `permanent`, which Vercel serves as 308). `pnpm check:redirects <base-url>` proves each one is a single hop to a 200 page; run it against the preview, since a 301 is permanent.
