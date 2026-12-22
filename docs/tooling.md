# Tooling and MCP servers

What Claude Code can reach from this project, what each connection is for and what is off limits. Record the date each row was checked.

## Project-level (committed)

| Server | Where it's declared | Used for | Guardrail |
| --- | --- | --- | --- |
| **Buffer** (`https://mcp.buffer.com/mcp`, HTTP) | `.mcp.json` | The `social-publisher` agent creates social posts as drafts and lists what is waiting for approval | `.claude/hooks/buffer-draft-only.mjs` blocks `create_post` and `edit_post` unless `saveToDraft` is true and the mode is not `shareNow` or `shareNext`. Nothing publishes without the owner approving it in Buffer |

Remove the row, `.mcp.json`, `.claude/settings.json` and the hook if the project has no marketing.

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

## Astro (home page)

The home page is built by Astro (`astro/`, pinned to an exact version). The other pages stay on Vite. `pnpm build` runs Vite into `dist/`, Astro into `dist-astro/`, then copies the home HTML and its hashed assets into `dist/`. Asset names carry content hashes, so the two builds cannot collide. Astro will own the rest of the site as it is ported (i18n routing is the reason it is here).

- Two compilers on purpose: the root uses TypeScript 7, `astro/` uses TypeScript 6, because `astro check` does not run on TypeScript 7. Only `astro/package.json` declares TypeScript 6.
- `astro check` (`pnpm check:astro`) is the linter for `.astro` files. Biome does not scan them: it reads the frontmatter wrongly and reports variables used by the template as unused. Everything else stays on Biome.
- Debt, declared: Astro has announced that `astro check` will be discontinued. When it goes, replace it and drop the TypeScript 6 install.
- Never write an inline `<script>` or `<style>` in a `.astro` file. Astro inlines short ones, and the CSP (`script-src 'self'`, `style-src 'self'`) blocks them in production only. `node scripts/check-dist.mjs` fails the build on any inline code in the Astro output, except the JSON-LD data block.
- Do not use Astro's `security.csp`: the stricter header from Vercel wins over the `<meta>`, so it adds nothing.
- `astro.config.mjs` sets `build.assets: "assets"` so the `/assets/(.*)` cache rule in `vercel.json` applies, and `cssTarget` so the CSS matches the Vite pages byte for byte.
