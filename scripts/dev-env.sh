#!/usr/bin/env bash
# Runs this checkout's dev build of plugbay in a home of its own, never the installed plugbay's.
# Agents working here use the installed plugbay as their MCP, so a dev binary must not reach its
# daemon, config, state, the keychain, or the Claude Code and Codex configs `setup` writes.
#
# The binary runs in <dev home>/project (a `root = true` project), never in this checkout: the
# CLI maps a linked worktree to the main checkout and would read and write its real plugbay.toml.
#
# Usage: scripts/dev-env.sh <plugbay arguments>   e.g. scripts/dev-env.sh ls
#        scripts/dev-env.sh --reset               stop the dev daemon and wipe the dev home
# PLUGBAY_DEV_NAME=<name> gives this caller a dev home of its own (one per agent in a worktree).
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
dev_name=$(printf '%s' "${PLUGBAY_DEV_NAME:-}" | tr -c 'A-Za-z0-9._-' '_')

# Short and fixed: the daemon socket lives at <home>/state/daemon.sock, and macOS caps socket
# paths at 104 bytes, which a home inside a long worktree path would overflow.
dev_home="/tmp/plugbay-dev-$(printf '%s' "$root${dev_name:+ $dev_name}" | cksum | cut -d ' ' -f 1)"
socket="$dev_home/state/daemon.sock"

refuse() {
  echo "dev-env: $1, refusing to run" >&2
  exit 1
}

if [ "${1:-}" = --reset ]; then
  if [ -S "$socket" ]; then "$0" stop || true; fi
  rm -rf "$dev_home"
  echo "dev-env: wiped $dev_home" >&2
  exit 0
fi

mkdir -p "$dev_home"
if [ -L "$dev_home" ] || [ ! -O "$dev_home" ]; then refuse "$dev_home is not a directory of yours"; fi
chmod 700 "$dev_home"
mkdir -p "$dev_home/home" "$dev_home/project"
if [ ! -e "$dev_home/project/plugbay.toml" ]; then printf 'root = true\n' >"$dev_home/project/plugbay.toml"; fi
if [ ${#socket} -ge 100 ]; then refuse "socket path $socket is ${#socket} bytes"; fi

binary=$(cd "$root" && cargo build --quiet --locked --package plugbay --bin plugbay --message-format json-render-diagnostics |
  sed -n 's/.*"executable":"\([^"]*\)".*/\1/p' | tail -1)
case "$binary" in
  "$root"/*) ;;
  *) refuse "the dev build is at '$binary', outside $root" ;;
esac

# `-C <dir>` is resolved here, since the binary runs in another directory, and may not point into
# a checkout of this repo for the same reason the binary does not run in one.
worktrees=$(git -C "$root" worktree list --porcelain | sed -n 's/^worktree //p')
resolve_project() {
  local dir
  dir=$(cd "$1" 2>/dev/null && pwd -P) || refuse "the project dir '$1' is not a directory"
  while IFS= read -r worktree; do
    worktree=$(cd "$worktree" 2>/dev/null && pwd -P) || continue
    case "$dir/" in
      "$worktree"/*) refuse "the project dir '$1' is inside the checkout $worktree, whose real plugbay.toml files the CLI would use; use a dir under /tmp with \`root = true\` in its plugbay.toml" ;;
    esac
  done <<<"$worktrees"
  printf '%s' "$dir"
}
args=()
while [ $# -gt 0 ]; do
  case "$1" in
    --) args+=("$@"); break ;;
    -C | --cd | --project)
      if [ $# -lt 2 ]; then refuse "$1 needs a directory"; fi
      dir=$(resolve_project "$2"); args+=("$1" "$dir"); shift ;;
    --cd=* | --project=*) dir=$(resolve_project "${1#*=}"); args+=("${1%%=*}" "$dir") ;;
    -C=*) dir=$(resolve_project "${1#-C=}"); args+=(-C "$dir") ;;
    -C?*) dir=$(resolve_project "${1#-C}"); args+=(-C "$dir") ;;
    *) args+=("$1") ;;
  esac
  shift
done

echo "dev-env: PLUGBAY_HOME=$dev_home${dev_name:+ (PLUGBAY_DEV_NAME=$dev_name)}, socket $socket (${#socket} bytes), default project $dev_home/project" >&2
cd "$dev_home/project"
exec env -u CLAUDE_CONFIG_DIR -u CODEX_HOME -u XDG_CONFIG_HOME -u XDG_STATE_HOME -u CLAUDE_PROJECT_DIR \
  PLUGBAY_HOME="$dev_home" \
  PLUGBAY_INSECURE_TEST_VAULT="$dev_home/vault.json" \
  HOME="$dev_home/home" \
  "$binary" ${args[@]+"${args[@]}"}
