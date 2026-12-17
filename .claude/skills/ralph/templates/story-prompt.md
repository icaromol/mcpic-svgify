# {{STORY_ID}}: {{STORY_TITLE}}

Fill every `{{...}}` and delete this line. The runner appends this file to `rules.md` as is.

## Goal

{{GOAL: one or two sentences. What exists after this story that didn't before, and why.}}

## Read first

- {{FILE_OR_DIR: what to read before touching anything}}

## Do

- {{CHANGE: concrete step, naming files and functions}}

## Allowed paths

{{PATHS: same prefixes as `paths` for this story in prd.json}}

## Done when

- {{CRITERION: checkable, ideally a command and what it prints}}
- `{{VERIFY_COMMAND: same command as verify in prd.json}}` exits 0.

## Out of scope

- {{NOT_THIS: what a reasonable session might touch and must not}}

Commit message: `{{TYPE}}: {{SUMMARY}}`
