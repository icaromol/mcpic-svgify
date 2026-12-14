# Hosting

Where the project runs, what it costs, and how to move it without a rewrite. Skip this file if the project is a library with nothing to host. Plan limits change often, so cite the page and the date for every number.

## What actually costs resources

| Piece | What it consumes | Weight |
| --- | --- | --- |
| Static pages and assets | Bandwidth on the host | Small: pages are 2 to 7 kB, initial JS about 50 kB brotli |
| The Inkvec WASM binary | Bandwidth, once per visitor, then cached as immutable | The heaviest asset: about 5.3 MB raw, 1.9 MB gzip |
| Tracing | The visitor's CPU, in a Web Worker | Nothing on the host: there is no backend |

## Options compared

| Option | Cost | Relevant limits | Commercial use | Notes |
| --- | --- | --- | --- | --- |
| Vercel (chosen) | Free tier in use | Not checked for this file: read the plan page and record the date before relying on a number | A free tier can be non-commercial only: check before adding ads or donations | Static output, WASM served as `application/wasm`, headers from `vercel.json` |
| Another static host | Not checked | Not checked | Not checked | The exit path: `dist/` is plain static files, but the headers and rewrites in `vercel.json` would be rewritten for the new host |

## Decision

D-003: Vercel at `open-svgify.vercel.app` until a custom domain is bought (SVG-14). Reason: the build is static, the WASM needs the right content type and immutable caching, and the CSP is applied from `vercel.json`. Exit path: `dist/` is plain static files, so moving means re-creating the headers and rewrites on the new host. No second target is built in CI yet, so that path is untested.

## Platform caveats

Write each caveat as something to check, not something assumed. Cases that applied to a previous project and are worth checking again:

1. A free tier can be non-commercial only. Ads and possibly donations need a paid plan or another host.
2. A free endpoint that fetches or proxies anything can be abused. Defenses that do not depend on the platform come first (same-origin checks, size caps, timeouts); a platform rate-limit rule exists only on that platform, so a self-hosted copy needs its own limit.
3. Hitting a plan limit can pause the project. Say what happens, and do not promise an alert unless someone can read that it is set.
4. A body size limit that belongs to the platform is not the product's limit. Keep the product's own cap in configuration.

## Reviewing pull requests from forks

If the host builds fork PRs, keep its fork protection on. Authorize a fork's deployment only after reading the diff, especially the host config, server code and the dependency manifest: authorizing runs the fork's code with the project's environment variables.

## Secrets and environment variables

- Mark every variable that holds a secret as sensitive (write-only) on the host.
- Keep host team ids, project ids and slugs out of repo files: the repository goes public.
- A bypass or automation token created for testing is revoked when the test ends.

## Portable layout

All behavior is in the static build: pages, one shared converter module and the Worker. The host-specific pieces are only `vercel.json` (rewrites, headers, cache rules) and the Vercel project settings. Leaving the host means re-creating those two things.

## When to move, and where

| Trigger | Target |
| --- | --- |
| The free tier blocks commercial use and the project needs ads or donations | A paid Vercel plan or another static host |
| A backend becomes necessary (excluded by D-002 today) | Revisit hosting together with that decision |

## Sources

- `vercel.json` and `docs/product/decisions.md` (D-003), read 2026-12-07.
- Vercel pricing and limits: not read for this file. Check the plan page and record the date before citing any number.
