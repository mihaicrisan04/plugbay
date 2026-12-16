#!/usr/bin/env bash
# Runs only the `mise run check` tasks that the changes since the merge-base with origin/main
# (committed, uncommitted and untracked) can affect. A file it cannot place runs everything.
set -euo pipefail

cd "$(dirname "$0")/.."

if ! base=$(git merge-base HEAD origin/main 2>/dev/null); then
  echo "check-changed: no merge-base with origin/main, running every check"
  exec mise run check
fi

changed=$(
  git diff --name-only --no-renames "$base"
  git ls-files --others --exclude-standard
)

rust=false deps=false js=false workflows=false shell=false everything=false
while IFS= read -r file; do
  case "$file" in
    "") ;;
    *.sh) shell=true ;;
    .github/workflows/*) workflows=true ;;
    LICENSE | *.md | docs/* | .agents/* | .claude/* | .gitignore) ;;
    apps/web/archive/* | apps/web/.agents/* | apps/web/.claude/* | apps/web/.codex/* | apps/web/.impeccable/*) ;;
    Cargo.toml | */Cargo.toml | crates/* | apps/gateway/*) rust=true deps=true ;;
    package.json | */package.json | scripts/check-deps.ts) js=true deps=true ;;
    *.rs | Cargo.lock | apps/cli/*) rust=true ;;
    *.ts | *.json | bun.lock | apps/dashboard/* | apps/web/* | packages/*) js=true ;; # biome.json, tsconfig.json, t3.json
    *) everything=true ;;
  esac
done <<<"$changed"

if [ "$everything" = true ]; then
  echo "check-changed: a change outside the known areas, running every check"
  exec mise run check
fi

tasks=()
if [ "$rust" = true ]; then tasks+=(check:fmt check:test); fi # check:test runs check:clippy first
if [ "$deps" = true ]; then tasks+=(check:deps); fi
if [ -n "$changed" ]; then tasks+=(check:docs); fi # a renamed file can break a path a doc names
if [ "$js" = true ]; then tasks+=(check:js); fi
if [ "$shell" = true ]; then tasks+=(check:shell); fi
if [ "$workflows" = true ] || [ "$shell" = true ]; then tasks+=(check:workflows); fi # workflows run shell too

if [ ${#tasks[@]} -eq 0 ]; then
  echo "check-changed: nothing to check (no changes, or only files no check covers)"
  exit 0
fi

echo "check-changed: ${tasks[*]}"
for task in "${tasks[@]}"; do
  mise run "$task"
done
