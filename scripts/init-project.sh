#!/usr/bin/env bash
# Turns a fresh copy of this template into a new project.
#
#   scripts/init-project.sh --name "My Tool" --slug my-tool --owner octocat \
#     --contact conduct@example.org --repo-url https://github.com/octocat/my-tool \
#     --description "One line about what it does." [--hosted-url URL] [--no-stacks] [--no-marketing]
#
# Run it once, in the copy, never in the template folder itself. It writes
# .template-initialized and refuses to run again while that file exists.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: scripts/init-project.sh [options]

Required:
  --name TEXT          Project name, for people to read ("My Tool")
  --slug TEXT          Repository and package name, lowercase with dashes ("my-tool")
  --owner TEXT         GitHub user or organization that owns the repository
  --contact EMAIL      Conduct contact. Use a GitHub noreply or a project address, not a private one
  --repo-url URL       Repository URL, no trailing slash
  --description TEXT   One line saying what the project does

Optional:
  --hosted-url URL     Public URL of the hosted app. Default: "none yet"
  --no-stacks          Delete the stacks/ folder (use it after copying an overlay, or when none applies)
  --no-marketing       Delete marketing/, the MCP file and the marketing rows in
                       docs/product/team.md, docs/product/dispatch.md and docs/tooling.md
  -h, --help           Show this help
EOF
}

name=""; slug=""; owner=""; contact=""; repo_url=""; description=""; hosted_url="none yet"
no_stacks=0; no_marketing=0

need() { [ $# -ge 2 ] || { echo "$1 needs a value" >&2; exit 2; }; }

while [ $# -gt 0 ]; do
  case "$1" in
    --name) need "$@"; name="$2"; shift ;;
    --slug) need "$@"; slug="$2"; shift ;;
    --owner) need "$@"; owner="$2"; shift ;;
    --contact) need "$@"; contact="$2"; shift ;;
    --repo-url) need "$@"; repo_url="$2"; shift ;;
    --description) need "$@"; description="$2"; shift ;;
    --hosted-url) need "$@"; hosted_url="$2"; shift ;;
    --no-stacks) no_stacks=1 ;;
    --no-marketing) no_marketing=1 ;;
    -h | --help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
  shift
done

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
marker=".template-initialized"

if [ -e "$marker" ]; then
  echo "This project was already initialized ($marker exists). Nothing was changed." >&2
  exit 1
fi

for pair in "name:$name" "slug:$slug" "owner:$owner" "contact:$contact" "repo-url:$repo_url" "description:$description"; do
  [ -n "${pair#*:}" ] || { echo "Missing --${pair%%:*}" >&2; usage >&2; exit 2; }
done
for value in "$name" "$slug" "$owner" "$contact" "$repo_url" "$description" "$hosted_url"; do
  case "$value" in
    *$'\n'*) echo "Values must be a single line" >&2; exit 2 ;;
  esac
done
case "$slug" in
  *[!a-z0-9._-]* | "") echo "--slug may only use lowercase letters, digits, dots, dashes and underscores" >&2; exit 2 ;;
esac
case "$repo_url" in
  */) echo "--repo-url must not end with a slash" >&2; exit 2 ;;
  http://* | https://*) ;;
  *) echo "--repo-url must start with http:// or https://" >&2; exit 2 ;;
esac
case "$contact" in
  *@*.*) ;;
  *) echo "--contact must look like an e-mail address" >&2; exit 2 ;;
esac

# The placeholder syntax is assembled here so this file never contains one literally.
open='{'
close='}'
ph() { printf '%s%s%s%s%s' "$open" "$open" "$1" "$close" "$close"; }

# The README and MANIFEST describe the template. The new project gets its own README, and
# keeps the template README's first-day checklist as docs/first-day-checklist.md.
if [ -f README.md ] && grep -q '^## First-day checklist' README.md; then
  {
    echo "# First-day checklist"
    echo
    sed -n '/^## First-day checklist/,/^## /p' README.md | sed -e '1d' -e '/^## /d'
  } >docs/first-day-checklist.md
fi
rm -f MANIFEST.md
# Personal, per-machine permissions: never carried into a new project.
rm -f .claude/settings.local.json
cat >README.md <<EOF
# $name

$description

**Status:** pre-release.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports go through [SECURITY.md](SECURITY.md). By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[AGPL-3.0-or-later](LICENSE)
EOF

if [ "$no_stacks" -eq 1 ]; then
  rm -rf stacks
fi

if [ "$no_marketing" -eq 1 ]; then
  rm -rf marketing .mcp.json
  [ -f docs/product/team.md ] && sed -i '/^| \*\*marketing\*\* /d' docs/product/team.md
  [ -f docs/product/dispatch.md ] && sed -i '/^| marketing | /d' docs/product/dispatch.md
  [ -f docs/tooling.md ] && sed -i -e '/^| \*\*Buffer\*\* /d' -e '/^Remove the row and `.mcp.json`/d' docs/tooling.md
fi

# sed replacement text: escape backslash, ampersand and the delimiter (a control character).
delim=$'\001'
esc() { printf '%s' "$1" | sed -e 's/[\\&]/\\&/g'; }

replace_all() {
  local file
  while IFS= read -r file; do
    sed -i \
      -e "s${delim}$(ph PROJECT_NAME)${delim}$(esc "$name")${delim}g" \
      -e "s${delim}$(ph PROJECT_SLUG)${delim}$(esc "$slug")${delim}g" \
      -e "s${delim}$(ph OWNER)${delim}$(esc "$owner")${delim}g" \
      -e "s${delim}$(ph CONTACT_EMAIL)${delim}$(esc "$contact")${delim}g" \
      -e "s${delim}$(ph REPO_URL)${delim}$(esc "$repo_url")${delim}g" \
      -e "s${delim}$(ph HOSTED_URL)${delim}$(esc "$hosted_url")${delim}g" \
      -e "s${delim}$(ph ONE_LINE_DESCRIPTION)${delim}$(esc "$description")${delim}g" \
      "$file"
  done < <(grep -rIlF --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=_ -- "$open$open" . || true)
}
replace_all

leftover="$(grep -rIlE --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=_ "$open$open[A-Z_]+$close$close" . || true)"

printf 'initialized %s (%s) on %s\n' "$name" "$slug" "$(date +%Y-%m-%d)" >"$marker"

echo "Initialized $name."
if [ -n "$leftover" ]; then
  echo "WARNING: unreplaced placeholders remain in:" >&2
  echo "$leftover" >&2
fi
cat <<'EOF'

Next:
  1. Read docs/first-day-checklist.md, then docs/go-public-checklist.md and docs/lessons-learned.md.
  2. Set the git author e-mail to your GitHub noreply address BEFORE the first commit:
       git config user.email "<your GitHub noreply address>"
  3. Edit CONTRIBUTING.md (scope, setup), docs/product/team.md (lanes) and docs/quality.md.
  4. Copy a stack overlay from stacks/ if one fits (see stacks/README.md), or write the CI commands in
     .github/workflows/ci.yml. Until then CI fails on purpose.
EOF
