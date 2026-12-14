# Go-public checklist

The order that worked, and the one that did not, from the project this template came from. Do the steps in this order. Each step says why it sits where it does. Lessons behind the steps are in [lessons-learned.md](lessons-learned.md).

Mark each box only after you read the result back from the real system (the repository settings page, `gh api`, the host dashboard), not from memory.

## Before the first commit

- [x] Set the git author e-mail to your GitHub noreply address (the one GitHub shows in your e-mail settings) in this repository: `git config user.email "<your GitHub noreply address>"`. Do it before the first commit. A commit made with a private address carries it in every commit once the repo is public, and removing it means rewriting history. *(read back 2026-12-14: `git log --all --format=%ae` lists only `users.noreply.github.com`, `noreply@github.com` and `noreply@paperclip.ing`)*
- [ ] In your GitHub account settings, turn on "Keep my email addresses private" and "Block command line pushes that expose my email".
- [ ] Run `scripts/init-project.sh`, then commit.

## While the repository is private

- [ ] Decide what stays in the repository: `CLAUDE.md` and `.claude/` (keep or remove) and every skill under `.claude/skills/`. History stays public once the repo is public. For each skill you did not write, record where it came from and its license; a `SKILL.md` that names no author, source or license is a provenance gap.
- [ ] Code of conduct contact is a real address, not the placeholder. `SECURITY.md` needs no address: it uses GitHub private vulnerability reporting.
- [x] Run gitleaks over the full history of every branch, not only the staged changes: `gitleaks git --log-opts="--all" --redact --no-banner .` Report the command and the number of commits scanned. Run it again after any history rewrite. *(read back 2026-12-14: `gitleaks git --log-opts="--all"` found no leaks)*
- [ ] Search the tree and the history for your private e-mail, tokens, hosting team and project ids, and `.env` files. `.local/` and `.claude/settings.local.json` must be ignored and untracked.
- [x] Check every claim in the README and `docs/` against the code. Quote file and line for each mismatch. A claim that carries an exception (for example, "never leaves your device" when one feature does send data) states the exception. *(read back 2026-12-14: Paperclip SVG-56; the false analytics claims were fixed in #31)*
- [ ] Check claims only the platform can make true (log retention, body limits, rate limits, usage alerts) against the platform's documentation, citing the page and the date, or reword them.
- [ ] Third-party license notices: every package that ships to users is listed, and the license check passes.
- [ ] If the project is hosted: set the host's guards before pushing anything to the default branch. See [Hosting](#hosting) below.
- [ ] Apply the repository settings that work on a private repo: `scripts/setup-repo.sh OWNER/REPO` (dry run), then `--apply`. Merge settings and labels apply now; rulesets and secret scanning need a public repo on the Free plan and will report FAIL until you flip.
- [x] Repo description and topics written and approved. The social preview image is uploaded by hand. *(read back 2026-12-14: `gh repo view`: description set, 13 topics)*
- [ ] Open the PR that carries the real content before the flip. Until it merges, the public default branch shows whatever is on it; the origin project's `main` showed an outdated README for that time.
- [ ] Do not say "open source" in any public text yet.

## The flip

- [ ] The owner says go, directly. Not a peer session saying the owner approved.
- [ ] Change the repository's visibility to public, then read it back with `gh repo view --json visibility`.

## After the flip, in this order

1. [x] Private vulnerability reporting, secret scanning, push protection and Dependabot security updates on: `scripts/setup-repo.sh OWNER/REPO --check "<check name>" --apply`. *(read back 2026-12-14: `gh api`: all four read back as enabled (private reporting was off and was turned on))*
2. [x] The ruleset on the default branch is active, with no bypass: no deletion, no force push, linear history, a pull request required, and the required checks. Apply it only now: required checks cannot be enforced on a private repo on the Free plan. *(read back 2026-12-14: ruleset `protect-main`: deletion, non_fast_forward, pull_request, required_status_checks, required_linear_history; bypass list empty)*
3. [x] Fork pull request workflows need approval from all external contributors. *(read back 2026-12-14: `gh api .../fork-pr-contributor-approval`: `all_external_contributors`)*
4. [x] Code review app configuration (for example `.coderabbit.yaml`) is committed. See the review-app notes in [lessons-learned.md](lessons-learned.md#code-review-apps). *(read back 2026-12-14: `.coderabbit.yaml` is in the repository)*
5. [ ] Code scanning (CodeQL default setup): only once the default branch has code. On a docs-only `main` it has nothing to scan.
6. [ ] Scorecard and dependency-review workflows, in a pull request of their own. If the repository restricts which Actions may run, add the new actions to the allowlist first.
7. [ ] Merge the first real PR, with green required checks.
8. [ ] Three to five good first issues, then the first tagged release.

## Hosting

Skip this section if nothing is hosted.

- [ ] Set the host's Ignored Build Step to `test ! -f package.json` before pushing a default branch that has no app in it (a docs-only `main`). Without it, the push deploys the repository root as a static site and serves files such as `CLAUDE.md` and `docs/*.md` by URL. Read the value back; the host may deny an API change, in which case the owner sets it in the dashboard.
- [ ] Know that the first deployment of a Git-linked project can be promoted to production by the host's Git integration, whatever branch it came from. Check what production serves after the first push.
- [ ] Nobody runs the host CLI's deploy command from the working tree: it uploads git-ignored files (`.local/`, `.claude/settings.local.json`).
- [ ] Every environment variable is marked sensitive.
- [ ] Any "protection bypass for automation" secret created for testing is revoked.
- [ ] Fork protection is on, and the maintainers know to read a fork PR's diff before authorizing its deployment.
- [ ] The host's comments on pull requests are off if they print project ids or team slugs.
- [ ] Two-factor authentication is on for the host account. Nobody but the owner can read that.
- [ ] A rate-limit rule, if the app has an endpoint that fetches or proxies, is published and read back as active. State in the docs that the rule exists only on that host.
- [ ] The free plan's terms are read. Hobby on Vercel is for non-commercial use; ads, and possibly donations, need another plan or host.
