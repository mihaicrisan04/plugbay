---
name: release
description: Cut a plugbay CLI release end to end — what is unreleased, the version bump, the checks before tagging, what the tag triggers (build, signing and notarization, GitHub Release, the Homebrew formula), and checking the result. Use when Mihai asks to cut, prepare, tag or ship a release, bump the version, asks what is ready to release, or when a release run or the tap update fails.
---

# Releasing plugbay

`docs/releasing.md` is the human document: one-time setup (tap deploy key, signing secrets), the workflow's jobs, testing the formula locally. This skill is the order an agent works in. Steps marked ⛔ wait for Mihai's explicit go-ahead; his go for one step never covers the next.

## Facts

- Only the CLI ships. Its version is `version` under `[workspace.package]` in the root `Cargo.toml`; every package inherits it, `Cargo.lock` follows after a build.
- Tags are `v<version>` and must match the `plugbay` package version, or the workflow's first job fails. A tag with a hyphen (`v0.4.0-rc.1`) is a GitHub prerelease and leaves the tap alone.
- The tag goes on the `main` commit that holds the version bump, once CI is green on it.
- The release PR is small: the bump in `Cargo.toml`, `Cargo.lock`, and the status line in the root `AGENTS.md` (`release v0.3.2 (#12)` is the model).

## 1. What is unreleased

```sh
git fetch origin --tags
git describe --tags --abbrev=0 origin/main
git log --oneline "$(git describe --tags --abbrev=0 origin/main)"..origin/main
gh run list -R mihaicrisan04/plugbay --branch main --limit 3
```

List what users would notice. Mihai picks the version and what goes in. Remind him of `docs/roadmap.md`, "Backlog: waiting on Mihai", whenever release work comes up.

## 2. Release PR

On a branch from `origin/main`: set the version under `[workspace.package]`, run `cargo build` so `Cargo.lock` picks it up, update the root `AGENTS.md` status line. Then:

```sh
mise run check
cargo metadata --no-deps --format-version 1 | jq -r '.packages[] | select(.name == "plugbay") | .version'
```

The second command is the workflow's own version check; it must print the new version. `README.md` must exist (every tarball ships it). ⛔ Commit, push and open the PR (title `release vX.Y.Z`) only when Mihai asks; merging is his.

## 3. Tag ⛔

After the release PR is merged and CI is green on `main`:

```sh
git fetch origin
git tag vX.Y.Z origin/main
git push origin vX.Y.Z
gh run watch -R mihaicrisan04/plugbay
```

## 4. What the tag runs (`.github/workflows/release.yml`)

1. **check-version**: the tag against the `plugbay` package version.
2. **build**: `cargo build --locked --release --package plugbay` for `aarch64-apple-darwin`, `x86_64-apple-darwin`, `x86_64-unknown-linux-gnu`, `aarch64-unknown-linux-gnu`. On macOS, `packaging/macos/sign.sh` signs with the Developer ID (identifier `io.github.mihaicrisan04.plugbay`, never change it: the keychain remembers it) and notarizes; without the secrets it warns and leaves the binary ad-hoc signed. Then `plugbay-vX.Y.Z-<target>.tar.gz` (binary, `README.md`, `LICENSE`) plus `.sha256`.
3. **release**: the GitHub Release with the tarballs, checksums, a combined `SHA256SUMS` and generated notes.
4. **homebrew-tap**: `packaging/homebrew/render.sh` fills `packaging/homebrew/plugbay.rb` and pushes `Formula/plugbay.rb` to mihaicrisan04/homebrew-tap as `plugbay: update to vX.Y.Z` (deploy key secret `HOMEBREW_TAP_DEPLOY_KEY`). If only this job failed, fix the cause and re-run that job.

## 5. Check the result

```sh
gh release view vX.Y.Z -R mihaicrisan04/plugbay
gh run list -R mihaicrisan04/plugbay --workflow release.yml --limit 1
```

The installed plugbay serves Mihai's running agents: `brew upgrade plugbay` and checking the signature on it (`codesign -dv --verbose=2 "$(which plugbay)"`, look for `TeamIdentifier=QJLTVSB2G4`) are his to run or approve ⛔. Shims move to the new daemon by themselves.

## Not verifiable locally

The workflow itself, signing and notarization (secrets live only in GitHub Actions), the tap push, and the keychain no-reprompt after an upgrade. Locally: `mise run check` (includes `actionlint` on the workflows) and rendering and installing the formula from a throwaway tap (`docs/releasing.md`, "Testing the formula locally").
