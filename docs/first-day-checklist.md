# First-day checklist


- [ ] `git init`, then set the author e-mail to your GitHub noreply address **before the first commit**: `git config user.email "<your GitHub noreply address>"`. This is the one mistake that forced a history rewrite last time.
- [ ] Decide which stack overlay to copy (see `stacks/README.md`), or write the commands in `.github/workflows/ci.yml`. Until you do, CI fails on purpose.
- [ ] Edit `CONTRIBUTING.md`: scope and non-goals, setup, the definition of the public surface, the order decisions are made in.
- [ ] Edit `docs/product/team.md` (lanes and the shared-file lock) and `docs/quality.md` (the bar).
- [ ] Pick the backlog ID prefix (the template uses `PRJ`) and replace it in `docs/product/backlog.md` and `.local/.claude/skills/pm/SKILL.md` (local only, not in the repository).
- [ ] Write the project's own README claims only as far as the code supports them.
- [ ] Read `docs/go-public-checklist.md` and `docs/lessons-learned.md` before the first push, not after.
- [ ] Run `scripts/setup-repo.sh OWNER/REPO` (dry run first) once the GitHub repository exists.

