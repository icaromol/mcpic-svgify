# Team and lanes

Who works on what, and the rules that keep them from colliding. The dispatcher agent (`.local/.claude/agents/dispatcher.md`, local only like every agent and skill) reads this file every tick. Edit it to change the team: the lanes below are a default, so rename them, add paths, or remove what the project doesn't need.

## Lanes

Workers are background subagents the dispatcher spawns. Each lane has owned paths, and no two lanes write the same file at the same time.

| Lane | Takes work from | Owns (writes) | Worker | Model |
| --- | --- | --- | --- | --- |
| **app** | Backlog items for the product code | `src/**` and its tests (edit) | `general-purpose` | sonnet |
| **quality** | Tooling, CI, docs on quality and hosting | Config files, `scripts/`, `docs/quality.md`, `docs/hosting.md` (edit) | `general-purpose` | sonnet |
| **marketing** | `.local/docs/marketing/plans/` and `/marketing` requests | `.local/docs/marketing/**`, `marketing/**` | The marketing agents, routed as in `.local/.claude/skills/marketing/SKILL.md` | sonnet |
| **reviewer** | Every finished item from the other lanes, before it goes to the git owner | Nothing (read-only) | `general-purpose` | opus |

Marketing never publishes. The most it produces is drafts that the owner approves.

## Shared-file lock

Files written by more than one lane's work. Only one lane may touch each at a time; the dispatcher records the holder on the board and releases it when the item is handed to the git owner.

Fill in: the dependency manifest and its lockfile, build and test configs, the app entry point, `README.md`.

When a lane needs one that another lane holds, its item waits. A lane can still take other eligible work.

## Hosting

Nobody runs the hosting CLI's deploy command from the working tree: it uploads git-ignored files (`.local/`, `.claude/settings.local.json`) as the deployment's source. Git sends what is committed, and the hosting provider's Git integration makes the deployments.

Fork PRs: authorize a fork PR's deployment only after reading its diff, above all the hosting config, the server code and the dependency manifest. Authorizing runs the fork's code in the build with the project's environment variables.

## Temporary worktrees

A temporary git worktree gets its own `node_modules` (a clean frozen install in it), never a symlink to the shared one: pnpm rewrites the links of a symlinked `node_modules` to point into the worktree, and removing the worktree then breaks the shared tree. Remove the worktree before the next gate run, and check that no link in `node_modules` points outside the repository.

## Not lanes

| Who | Role |
| --- | --- |
| **Git owner**: the one interactive session that commits (confirm its name with `ListAgents`; names change) | The only one who runs git. Receives file lists and commit messages. Also owns CI, PRs and repo settings |
| **The owner** (the human) | Scope, priorities that change scope, anything outward-facing (publishing, hosting and GitHub settings, purchases), the Q-### questions in `decisions.md` |
| **PM** (`claude --agent pm`; name the session `pm` with `/rename` so the dispatcher can message it) | The only writer of `backlog.md`, `status.md`, `decisions.md` and `specs/`. Grooms items, applies the statuses the dispatcher reports, takes scope questions to the owner. The dispatcher writes `dispatch.md` only |
| Other interactive sessions | Not controlled by the dispatcher. It may message them with a request and never assumes they act on it |

## Handoff protocol

1. Worker reports → dispatcher re-runs verification itself.
2. Reviewer reads the diff and returns a verdict.
3. Dispatcher sends the git owner: exact file list (flagging any shared file that also carries another lane's changes), suggested conventional-commit message, no AI attribution.
4. Dispatcher tells the PM; the PM sets the backlog status: `Review` once committed on a branch, `Done` only once merged to `main`.

When a role changes hands between sessions, use [handoff-template.md](handoff-template.md).

## Escalation

Blockers, scope questions and anything outward-facing go under "Needs the owner" in [dispatch.md](dispatch.md), each with a recommendation and a default that applies if the owner doesn't answer. Scope is never the default.
