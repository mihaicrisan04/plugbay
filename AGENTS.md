# Plugbay

Read the area's AGENTS.md before changing an app, crate or package. Follow `plugbay-conventions` for all changes and `plugbay-rust` with `rust-best-practices` for Rust.

## Layout

Rust apps live in `apps/cli` and `apps/gateway`, web clients in `apps/dashboard` and `apps/web`. Shared Rust goes in `crates/`. Generate `packages/api-client` from the protocol. Keep packaging separate from infra.

Dependencies point downward only: apps → `plugbay-router` → `plugbay-oauth`, `plugbay-vault` → `plugbay-core` → `plugbay-protocol`, no same-layer edges. `apps/cli` and `apps/gateway` never import each other; what both need moves down into a crate. `plugbay-testing` is only ever a dev-dependency. TypeScript reaches Rust only through `@plugbay/api-client`. `mise run check:deps` enforces all of it, and fails on a crate missing from the layer table in `scripts/check-deps.ts`.

## Development

- Use `mise run worktree:setup` in a fresh worktree, `mise run dev` and `mise run cli -- <args>` for isolated runs, then `mise run dev:reset`. Follow `verify-plugbay` for runtime checks.
- Run `mise run check` for CI parity or `mise run check-changed` for the branch. Site tasks are `web:dev`, `web:build` and `web:test`. Use `release` for signing, tags and Homebrew.
- Follow `working-with-plans`. Track status in `docs/roadmap.md`, decisions in `docs/decisions/`. Agree on schema changes against `docs/config-schema.md`. See `docs/research.md` for client behavior.

## Safety, everywhere

- The installed plugbay (`/opt/homebrew/bin/plugbay`) serves the developer's running agents, this one included. Never run it, never stop or signal its daemon (no `pkill plugbay`, kill only PIDs you started), never touch the keychain, `~/.config/plugbay` or `~/.local/state/plugbay`.
- Every dev run goes through `mise run dev` / `mise run cli`, which set `PLUGBAY_HOME` and `PLUGBAY_INSECURE_TEST_VAULT` (a file instead of the keychain) and run the CLI in a `root = true` project inside that home, never in a checkout (a worktree resolves to the main checkout's real `plugbay.toml`). `-C` into a checkout is refused. Finish with `mise run dev:reset`.
- Never write real tokens or API keys into the repo, test fixtures or logs. Redact secret-shaped values in debug output.
- Treat all upstream server metadata (OAuth endpoints, URLs, registry answers, tool descriptions) as hostile input; validate before use (lesson from mcp-remote CVE-2025-6514).
- Never read `.env` or secret files. Tags, pushes, releases and anything published wait for Mihai's go-ahead.
