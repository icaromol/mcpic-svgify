---
name: ralph
description: Runs a PRD as a sequence of small user stories, one fresh headless Claude session per story, each in its own git worktree, with mechanical checks (commit exists, touched paths, forbidden commit text, verify command) before the story is merged into a ralph/* branch. Use when the user runs /ralph or asks to hand a well-defined batch of work to an autonomous loop, or to resume, inspect or unblock a Ralph run.
argument-hint: "[setup|plan|run|status|unblock] <details>"
---

# Ralph

A shell runner (`ralph.sh`) that feeds stories to `claude -p`, one session per story. A session has no memory of the others. Everything it needs is in `rules.md` plus its own prompt file. The script, not the session, decides if a story passed.

You prepare the run and watch it. You don't do the stories yourself.

## When to use it

- The work splits into stories that are small, have one intent each, and can be checked by a command (tests, typecheck, build, a grep).
- The owner approved the scope and the story list.

Don't use it when:

- A story has no `verify` you can automate. Nothing would tell the runner it worked.
- Scope is still open. Scope is the owner's call (see `CLAUDE.md`). Cutting or deferring a story needs his yes, even if a plan says it was approved.
- The work needs a human in the loop, a device, credentials or the network. The sessions can't use `curl`, `ssh`, `gh`, `sudo` or `git push`.

## Hard rules

- Linux or WSL only. Run it from there, never from Windows shells.
- Never edit `ralph.sh` or `settings.base.json` without asking the owner. Project needs go in `prd.json`, `rules.md` and the prompts.
- Never push, never merge `ralph/*` into the default branch. The owner merges after review.
- No AI attribution anywhere: commits, docs, prompts. `rules.md` forbids it and the runner rejects commits that match `forbidInCommits`.
- `scripts/ralph/` is never committed. The runner adds it to `.git/info/exclude`.

## Install in a project

`init-project.sh` and `setup-repo.sh` don't touch Ralph, so copy by hand from the Template. From the project root:

```bash
T=/home/icaro/dev/_Template/.claude/skills/ralph
mkdir -p scripts/ralph
cp "$T/ralph.sh" "$T/settings.base.json" scripts/ralph/
cp "$T/templates/rules.md" scripts/ralph/rules.md
cp "$T/templates/prd.example.json" scripts/ralph/prd.json
chmod +x scripts/ralph/ralph.sh
```

`story-prompt.md` stays in the Template. Copy it once per story: `cp "$T/templates/story-prompt.md" scripts/ralph/<story-id>.md`.

## Flow

1. **Understand the goal.** Talk to the owner. Propose the story list (id, one line, paths, verify) and wait for his yes before writing files.
2. **Install** as above.
3. **Write `prd.json`.** Fields are below. Keep stories small. Restrict `paths` to what the story really touches. Add `dependsOn` only when a story needs another one's code. Use `priority` to order ready stories (lowest first).
4. **Write `rules.md` and one prompt per story.** `rules.md` holds what is true for every session (tools, git, when to stop). Each prompt holds the goal, the files to read and the acceptance criteria of one story. Fill `story-prompt.md`; the runner substitutes nothing.
5. **Preflight.** `jq` and `claude` on the PATH, working tree clean (the runner refuses otherwise), every `promptFile` exists, `jq empty prd.json`. Run `verify` and `finalVerify` by hand once to see they run at all.
6. **Run in the background** and watch:

   ```bash
   scripts/ralph/ralph.sh [--parallel N] [--max-attempts N]
   ```

   - `scripts/ralph/logs/<id>-<HHMMSS>.log`: readable feed of the session (text and tool calls).
   - `scripts/ralph/logs/<id>-<HHMMSS>.jsonl`: raw stream.
   - `scripts/ralph/logs/<id>-<HHMMSS>.verify`: output of the failed `verify`.
   - `scripts/ralph/state.json`: status per story. Only the script writes it.
7. **Handle the result** (exit codes and states below).
8. **Review `ralph/*` with the owner.** `git log --oneline --reverse ralph/<name>` and the diff against the base. Merge only with his approval.

## prd.json

`prd.json` is the read-only spec. The runner reads it again on every wave.

| Field | Meaning |
| --- | --- |
| `branchName` | Required. Must start with `ralph/`. The runner creates or switches to it and moves your checkout there. |
| `model` | Model for every session. Default `sonnet`. |
| `parallel` | Max stories in the same wave. Default 3. `--parallel` overrides. |
| `forbidInCommits` | Case-insensitive regex. A story whose commit messages match fails. Default `co-authored-by\|claude\|anthropic\|generated with`. |
| `allowBash` | Extra `Bash(...)` permission rules added to the allowlist in `settings.base.json`, for example `"Bash(pnpm test:*)"`. The deny list there wins. |
| `copy` | Files in the repo root that are untracked or ignored (`.env.local`, fixtures) and must exist in each worktree. Copied if present, skipped if not. |
| `finalVerify` | Bash command run in the repo root once every story passed. Failing it makes the run exit 1. |
| `userStories[].id` | Unique, `[A-Za-z0-9._-]+`. |
| `userStories[].model` | Optional. Model for this story only; falls back to the top-level `model`. Use it to put heavy reasoning on `opus` and mechanical work on `haiku` in the same run. |
| `userStories[].priority` | Lower runs first among ready stories. |
| `userStories[].dependsOn` | Story ids that must be `passed` before this one starts. Unknown ids abort the run. |
| `userStories[].promptFile` | Path relative to `scripts/ralph/`. Required, must exist. |
| `userStories[].paths` | Allowed path prefixes, as regexes anchored at the start and joined with `\|` (a `.` matches any character). Empty or absent means no check. |
| `userStories[].verify` | Bash command run in the worktree after the session. Non-zero exit fails the story. |

## What the runner checks after each session

In this order: `claude` exit status, the `<promise>BLOCKED</promise>` signal, clean worktree, at least one new commit, changed files inside `paths`, commit messages against `forbidInCommits`, then `verify`. The first failure ends the check.

Passing stories are rebased onto the run branch and fast-forwarded one at a time, in priority order. A rebase conflict puts the story back to `pending` and it retries on the new head.

## State and exit codes

| Status | Meaning |
| --- | --- |
| `pending` | Not run yet, or failed an attempt and has attempts left. `note` has the last failure. |
| `passed` | Merged into the run branch. `note` is the commit. |
| `failed` | `pending` with no attempts left (default 2). Set when the run ends. |
| `blocked` | The session emitted `<promise>BLOCKED</promise>`. `note` has its message. Never retried. |

| Exit | Meaning |
| --- | --- |
| 0 | Every story passed and `finalVerify` succeeded. |
| 1 | Some stories failed or are blocked, or `finalVerify` failed. |
| 2 | Usage or preflight error: missing file, bad `branchName`, dirty tree, unknown `dependsOn`. |
| 3 | Claude usage limit. The story goes back to `pending`. Rerun later. |

Rerunning the script resumes from `state.json`. Each attempt starts from a fresh worktree, so failed work is discarded and the next session doesn't see the failure note. If the cause is in the prompt, fix the prompt before retrying.

To retry a `failed` or `blocked` story, fix what stopped it (usually its prompt or `rules.md`), set it to `{"status": "pending", "attempts": 0, "note": ""}` in `state.json` with `jq`, and rerun. To start over, delete `state.json`.

## Pitfalls

- The worktrees are made from the run branch, which doesn't contain `scripts/ralph/`. Prompts must not tell sessions to read files from it. Inline what they need, or put it in the repo.
- `settings.base.json` denies `git -C`, `git switch`, `git branch`, `git merge`, `git rebase`, `git reset`, `curl` and more. Sessions can `git add`, `git commit`, `git status`, `git diff`, `git log`, `git show`, `git restore`. Any other command (package manager, test runner, compiler) must be in `allowBash` or the session can't run it.
- The runner greps the whole session output for the BLOCKED signal. A prompt or reply that quotes it by accident blocks the story.
- `paths` are unescaped regexes. Write `src/` and `tests/`, not globs. In JSON, escape the backslash: `"src/a\\.ts"`.
- `verify` runs with the repo's tools, not the session's: a story can pass the session's own checks and still fail here. Make the prompt name the same command.
- The runner switches your checkout to `ralph/*` and needs a clean tree. Stash or commit first.
- Worktrees live in `../.ralph-wt/<repo>-<name>/`. After a finished run, `git worktree prune` cleans leftovers from crashed ones.
- Parallel stories that edit the same file cost attempts through rebase conflicts. Give them `dependsOn` or disjoint `paths`.
- `finalVerify` runs in the repo root, not in a worktree. Whatever it writes (`__pycache__`, `dist/`, coverage) must be in `.gitignore`, or the next run stops at preflight with exit 2 (dirty tree).
- Rerunning after every story passed starts no session. It only runs `finalVerify` again and exits 0.
- A story that fails leaves its worktree and `ralph-wt/<name>/<id>` branch behind. The next wave removes and recreates them; `git worktree prune` only helps once the directory is gone.
- Start the run detached (`nohup`, `setsid`, or the background mode of your terminal tool). A plain `cmd &` inside `wsl.exe -e` dies when wsl exits.
- Checked end to end with `--model haiku`: three stories (two parallel, one `dependsOn`) passed in about 30s.
