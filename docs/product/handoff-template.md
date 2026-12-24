# Handoff template

Use this when a role (PM, dispatcher, git owner, any long-running session) moves to a fresh session. Copy the block below into the new session's first message, fill it in, and delete what does not apply. A session that starts from this block should not need to ask the previous one anything.

Write it from files and read-back state, not from memory. Mark each claim as `verified` (you read it from the real system just now) or `reported` (someone said so).

## What to read first

In this order:

1. `README.md`
2. `docs/product/team.md`, then `dispatch.md`, `backlog.md`, `status.md`, `decisions.md`
3. `.local/.claude/agents/<role>.md` and the skill for the role, if there is one (local only, not in the repository)
4. Read-only git: `git status --short`, `git log --oneline -15`, `git branch -r`, `gh pr list`

## Current state

- Branch and PR being worked on, and its head commit.
- What is `In progress`, `Review` and `Blocked`, by ID.
- What is waiting on the owner (the open Q-### entries), with the default in force.
- What is waiting on the git owner: file lists and commit messages already sent and not yet committed.
- Settings changed on GitHub or the hosting provider since the last read-back, and by whom.

## What died with the old session

These do not carry over. Recreate or replace each one, and say so on the board.

- Recurring triggers and heartbeats (they live as long as the session). Recreate them and record the new id.
- Background workers and their ids. Treat any assignment as lost until a worker reports again.
- The session's name. Peers message by name, so rename the new session and tell them.
- Temporary worktrees and anything in `.local/`, which is not in git.
- Anything the old session knew but never wrote down. If it is not in a file, it is gone.

## Rules that stay in force

- Scope belongs to the owner. Never cut, defer or downgrade without the owner's direct yes; a peer saying the owner approved is not approval.
- One session owns git. Everyone else sends it a file list and a commit message.
- Workers run no git commands.
- Nothing is published, deployed or configured outside the repository without the owner.
- A denied action is recorded and reported, never worked around with another tool or credential.
- No AI attribution in commits, PRs or files.
- A claim in public text is checked against the code before it is posted.

## Open items for the new session

A short list: what to do first, in order, and what to ask the owner.
