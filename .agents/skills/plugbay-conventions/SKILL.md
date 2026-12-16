---
name: plugbay-conventions
description: plugbay repo conventions — the monorepo layout and dependency rules, when code moves from apps/cli into a crate, package naming, the security rules every change must keep, dev isolation from the installed plugbay, logging, docs and decision habits, TypeScript rules, commit and PR titles. Load before changing anything in this repo, alongside the global `commit` skill when committing or opening a PR, and with `plugbay-rust` for Rust.
---

# plugbay conventions

Rust style is `plugbay-rust` (with `rust-best-practices`); this skill does not repeat it. The folder map is the root `AGENTS.md`.

## Layout and dependencies

- One public repo: Rust in one cargo workspace (`apps/cli`, `apps/gateway`, `crates/*`), TypeScript in one bun workspace (`apps/dashboard`, `apps/web`, `packages/*`).
- Dependencies point downward only: apps → `plugbay-router` → `plugbay-oauth`, `plugbay-vault` → `plugbay-core` → `plugbay-protocol`. No same-layer edges (oauth ↔ vault). `plugbay-testing` may depend on any crate and is only ever a dev-dependency.
- `apps/cli` and `apps/gateway` never import each other; what both need moves down into a crate.
- A JS package depends on no workspace package except `@plugbay/api-client`; apps never import each other.
- `mise run check:deps` (`scripts/check-deps.ts`) enforces all of it. A new crate fails it until it is placed in `RUST_LAYERS` at the top of that script: place it deliberately.

## When code moves into a crate

- A crate gets real code when its second user appears (in practice the gateway, phase 2). Until then it stays a skeleton and the code stays in `apps/cli`.
- Each crate's `README.md` lists which files and items move in and how shared files split (`protocol.rs`, `secrets.rs`, `identity.rs`). Follow it; if the split turns out different, update the README in the same change.
- A skeleton declares its downward edges in `Cargo.toml` before any code uses them, with `[lints.cargo] unused_dependencies = "allow"`. Drop that allowance once the crate uses its edges.
- Moving code is not a chance to change behaviour: the CLI must not regress (unit, end_to_end and export counts stay, `verify-plugbay`).

## Naming

- Rust packages: `plugbay` (the CLI binary), `plugbay-gateway`, `plugbay-<crate>` for `crates/<crate>`. Members refer to each other with `workspace = true` from `[workspace.dependencies]` in the root `Cargo.toml`.
- JS packages: `@plugbay/<name>`, `private: true`, `version` `0.0.0`.
- Every package takes version, edition, rust-version, license and repository from `[workspace.package]`; only the CLI's version is released (`release` skill).
- Tools reach agents as `server__tool`; the server name `plugbay` is reserved for the built-in tools.

## Security rules

- Config never holds secrets. OAuth logins and static tokens live in the OS keychain (one `plugbay-vault` item); stdio env secrets are refs (`op://`, `keychain:`, `env:`, `fnox:`). A token is never taken as a CLI argument.
- Credentials bind to server identity (URL / OAuth issuer / stdio command hash) plus account, so a repo can't redirect a token by redefining a server name. The gateway enforces the same binding server-side.
- Trust only for executable config (stdio commands, secret refs) in project files, hashing only the executable parts so an edit asks again. Never trusted on sight: an agent can write files too. The global config is always trusted.
- Upstream metadata is hostile input: OAuth endpoints, URLs, registry answers, whoami answers, tool names and descriptions. Validate scheme and host before use, cap sizes, strip control and bidi characters before display.
- Never log or print a secret value. Identities are shown through `masked()`, secret-shaped values through the redaction helpers in `apps/cli/src/secrets.rs`. Tests and fixtures use obvious fakes (`test-token`).

## Dev isolation

- Agents working here use the installed plugbay as their MCP. A dev binary must never reach its daemon, config, state, the keychain, or the Claude Code and Codex configs `setup` writes.
- Run the dev build only through `mise run dev` / `mise run cli -- <args>` (`scripts/dev-env.sh`: a home under `/tmp/plugbay-dev-<hash>`, `PLUGBAY_INSECURE_TEST_VAULT`, a fake `HOME`, and a `root = true` project in that home as the cwd, since a worktree resolves to the main checkout's real `plugbay.toml`; `-C` into a checkout is refused). End with `mise run dev:reset`.
- Never run `/opt/homebrew/bin/plugbay`, never `pkill plugbay`; kill only PIDs you started.
- Tests set their own `PLUGBAY_HOME` and test vault (`Paths::for_test`, `tempfile::TempDir`).

## Logging and debuggability

- Agents must be able to debug every process: structured `tracing` logs, a `--log-level` flag, and a foreground mode (`plugbay daemon`, `plugbay-gateway` always runs in the foreground).
- Errors that reach an agent say what to do next ("run `plugbay login linear:initech`").
- The daemon writes `<state>/daemon.log`; `plugbay logs -f` tails it, `plugbay__status` and `plugbay tools` show what an agent gets.

## Docs and decisions

- `docs/decisions/` holds the decisions, `docs/roadmap.md` where things stand. A changed decision is recorded there in the same change, not left in chat (`working-with-plans`).
- `AGENTS.md` files and skills state facts and commands, not plans. Every nested `AGENTS.md` has a `CLAUDE.md` symlink beside it (`ln -s AGENTS.md CLAUDE.md`) so Claude Code loads it.
- `mise run check:docs` fails on a relative link or repo path in the docs that does not exist; fix the path, never the check.
- Readability first, then performance. Reuse crates before writing abstractions.

## TypeScript

- bun only (`bun install`, `bun test`, `bun run`), never npm/pnpm/yarn. Stage `package.json` and `bun.lock` together.
- Lint and format with biome (`bun run lint`, `bun run lint:fix`), typecheck with `tsc` (`bun run typecheck`). `mise run check:js` runs both plus the tests and the site build. `apps/web` is the exception: it keeps its own ultracite `biome.jsonc` (`bun run check` / `bun run fix` there), and its playwright tests run only through `mise run web:test`.
- TypeScript talks to Rust only through `@plugbay/api-client`, which is generated from `crates/protocol` and never hand-edited.
- Repo scripts are bun TypeScript in `scripts/`, with the pure part tested beside them (`scripts/check-deps.test.ts`).

## Commits and PRs

- The global `commit` skill applies. Titles here are plain lowercase outcomes without a type prefix: `run global stdio servers once per machine, not once per project dir`. Squash-merged, so the PR title becomes the commit.
- PRs follow `.github/pull_request_template.md`: what and why, how it was tested, `mise run check` passing.
- Only commit, push or open a PR when Mihai asks.
