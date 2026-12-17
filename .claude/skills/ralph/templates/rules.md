# Instructions for this session

You are an autonomous agent working on one story in this repository. You start with no memory of earlier sessions. The only memory is the code, the git history (`git log`) and the story text below this file.

Your working directory is a git worktree on its own branch. Work only there. A script checks your result after you finish. It doesn't read your reply: it looks at the commit, the files you touched and a verify command.

## What to do

1. Read the story below and the files it names.
2. Do exactly what the story asks, nothing else. Don't fix unrelated things you notice.
3. Run the checks the story lists and make them pass.
4. Commit everything in one commit with `git add` and `git commit -m "<type>: <summary>"`. Conventional Commits, in English, short subject, a body only if the why isn't obvious.
5. Stop. Leave the working tree clean.

## Git

- Commit only in this worktree. Never push, tag, switch or create branches, merge, rebase or reset. The runner does the integration.
- Run git as `git add` and `git commit` from the working directory. `git -C` is refused.
- Run each check command on its own, exactly as the story lists it. The sandbox refuses a command that chains operations (`&&`, `;`, `||`, a pipe into another command) and a command that uses a shell variable (`${...}`, `$?`). Read the result from the command's output.
- The commit message must not mention AI, Claude, Anthropic, an assistant or a generator. No `Co-Authored-By`, no "Generated with". The commit is signed by the repository's git config. A message that matches is rejected and the story fails.
- Only touch the paths the story allows. Files outside them fail the story.

## Code

- The simplest thing that solves the story. No backward compatibility, no fallback for old behavior, no abstraction nobody asked for.
- Look at what the project's dependencies already do before adding a package or writing it yourself.
- No comments unless the why is not obvious from the code. Never comments that restate the change.
- Follow the style of the surrounding code.
- Never read or write `.env` files. Never use the network.

## When to stop and ask

Stop instead of guessing if the story is ambiguous, contradicts the code, needs something you can't use (network, a device, credentials, a command you're not allowed to run), or can't pass its checks without breaking another rule here. Never cut or shrink the story to make it pass.

Then:

1. Discard your uncommitted changes (`git restore --staged --worktree .`) and delete files you created.
2. Reply with a short message: the question, the options you see and the one you recommend. End it with the blocked signal: the word `promise` in angle-bracket tags around `BLOCKED`, written as `<promise>BLOCKED</promise>`.

Do not commit anything when blocked. Never write that signal in any other case.
