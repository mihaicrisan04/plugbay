#!/usr/bin/env bash
# Seeds a fresh checkout's target/debug with an APFS clone of another checkout's (default: the
# sibling worktree built most recently), minus this repo's own packages, so only those compile.
# A clone shares no file with its source, so neither checkout can overwrite the other's binaries.
#
# Usage: scripts/seed-cargo-target.sh [source-checkout]. Prints one summary line.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
debug="$root/target/debug"

if [ -e "$debug" ]; then
  echo "kept the existing target/debug"
  exit 0
fi
if [ "$(uname)" != Darwin ]; then
  echo "not seeded (needs APFS clones)"
  exit 0
fi

# Built by the current cargo layout (target/debug/build/<package>/<hash>/fingerprint), not the
# old one (target/debug/.fingerprint) that the current cargo would ignore.
usable() {
  [ -d "$1/target/debug/build" ] && [ ! -d "$1/target/debug/.fingerprint" ] && [ "$1" != "$root" ]
}

source_checkout=${1:-}
if [ -z "$source_checkout" ]; then
  while IFS= read -r checkout; do
    if usable "$checkout" && { [ -z "$source_checkout" ] ||
      [ "$checkout/target/debug/build" -nt "$source_checkout/target/debug/build" ]; }; then
      source_checkout=$checkout
    fi
  done < <(git -C "$root" worktree list --porcelain | sed -n 's/^worktree //p')
  if [ -z "$source_checkout" ]; then
    echo "not seeded (no other checkout has a build from this cargo's layout)"
    exit 0
  fi
elif ! usable "$source_checkout"; then
  echo "not seeded ($source_checkout has no build from this cargo's layout)"
  exit 0
fi

# A half-seeded target could hold another checkout's builds of this repo's packages, which cargo
# may take as fresh: on any failure from here on, remove it.
seeded=false
trap 'if [ "$seeded" = false ]; then rm -rf "$debug"; echo "seed-cargo-target: failed, removed the half-seeded $debug" >&2; fi' EXIT

mkdir -p "$root/target"
cp -c -R "$source_checkout/target/debug" "$debug"
cp "$source_checkout/target/CACHEDIR.TAG" "$root/target/" 2>/dev/null || true

# Everything built from this repo's sources goes (units of the plugbay* packages, incremental
# state, examples, the binaries copied up to target/debug): cargo judges those fresh by file
# times, which a copied build can fool.
rm -rf "$debug"/build/plugbay "$debug"/build/plugbay-* "$debug/incremental" "$debug/examples"
find "$debug" -maxdepth 1 -type f ! -name '.cargo-*' -delete
seeded=true

echo "seeded from $source_checkout (APFS clone, this repo's packages removed)"
