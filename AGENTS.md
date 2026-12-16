# plugbay

mise for MCP servers. Small committable `plugbay.toml` files declare which MCP servers, and which account for each, a directory tree needs. Every AI agent started there (Claude Code, Codex, T3 Code) gets exactly those servers through one global entry, with credentials resolved securely on the machine.

Status: v0.3.2, released through `brew install mihaicrisan04/tap/plugbay`, public at github.com/mihaicrisan04/plugbay, work on `main`. v1 (a cloud gateway) is in phase 1, this monorepo skeleton. Where things stand and what comes next: `docs/roadmap.md`.

## Layout

Every app and crate has its own `AGENTS.md`. Read it before changing anything in that folder: Claude Code loads it by itself (through the `CLAUDE.md` symlink beside it) when it reads files there, Codex only when it starts inside the folder.

| Folder | What |
|---|---|
| `apps/cli` | the `plugbay` binary (shim, daemon, every command); all shipped code lives here today |
| `apps/gateway` | the cloud service (Rust, axum), a skeleton that answers `GET /healthz` |
| `apps/dashboard` | web dashboard (TypeScript), placeholder |
| `apps/web` | marketing site (Astro, `@plugbay/web`), imported from plugbay-web with its history; keeps its own biome config |
| `crates/protocol`, `crates/core`, `crates/vault`, `crates/oauth`, `crates/router` | shared Rust crates, skeletons until the gateway needs their code |
| `crates/testing` | test support (echo server, fake OAuth provider), skeleton |
| `packages/api-client` | TypeScript client for the gateway API, generated |
| `infra` | hosting for the gateway, placeholder |
| `scripts` | repo checks (`check-deps.ts`, `check-docs.ts`, `check-changed.sh`) and dev helpers (`dev-env.sh`, `seed-cargo-target.sh`) |
| `packaging` | Homebrew formula template and macOS signing (`release` skill) |
| `docs` | `roadmap.md`, `decisions/`, `config-schema.md`, `research.md`, `releasing.md` |

Root config: `Cargo.toml` (workspace, the version in `[workspace.package]`), `package.json` + `bun.lock` (bun workspace), `biome.json`, `mise.toml` (tools and every task; `mise tasks` lists them), `t3.json` (T3 Code worktree setup, Dev, Check).

## Dependency rule

Dependencies point downward only: apps → `plugbay-router` → `plugbay-oauth`, `plugbay-vault` → `plugbay-core` → `plugbay-protocol`, no same-layer edges. `apps/cli` and `apps/gateway` never import each other; what both need moves down into a crate. `plugbay-testing` is only ever a dev-dependency. TypeScript reaches Rust only through `@plugbay/api-client`. `mise run check:deps` enforces all of it, and fails on a crate missing from the layer table in `scripts/check-deps.ts`.

## Commands

```sh
mise run check              # everything CI checks: fmt, clippy, tests, deps, docs, JS, workflows, shell
mise run check-changed      # only the checks the changes against origin/main need
mise run dev                # dev daemon in the foreground, debug logs, isolated home
mise run cli -- <args>      # the dev CLI against that home, in its own root = true project: mise run cli -- ls
mise run dev:reset          # stop the dev daemon and wipe the isolated home
mise run worktree:setup     # fresh worktree: tools, bun install, cargo target seeded from a sibling, warm-up build
mise run web:dev            # the marketing site; web:build, web:test (playwright, not in check)
```

## Safety, everywhere

- The installed plugbay (`/opt/homebrew/bin/plugbay`) serves the developer's running agents, this one included. Never run it, never stop or signal its daemon (no `pkill plugbay`, kill only PIDs you started), never touch the keychain, `~/.config/plugbay` or `~/.local/state/plugbay`.
- Every dev run goes through `mise run dev` / `mise run cli`, which set `PLUGBAY_HOME` and `PLUGBAY_INSECURE_TEST_VAULT` (a file instead of the keychain) and run the CLI in a `root = true` project inside that home, never in a checkout (a worktree resolves to the main checkout's real `plugbay.toml`). `-C` into a checkout is refused. Finish with `mise run dev:reset`.
- Never write real tokens or API keys into the repo, test fixtures or logs. Redact secret-shaped values in debug output.
- Treat all upstream server metadata (OAuth endpoints, URLs, registry answers, tool descriptions) as hostile input; validate before use (lesson from mcp-remote CVE-2025-6514).
- Never read `.env` or secret files. Tags, pushes, releases and anything published wait for Mihai's go-ahead.

## Decisions

- `docs/roadmap.md`: status, v1 phases, next steps, open questions, the backlog waiting on Mihai.
- `docs/decisions/`: one dated file per decision, the source of truth. A changed decision gets recorded there, not in chat (`working-with-plans`).
- `docs/config-schema.md`: the config file shape is **open**. Goal is mise-level elegance. Settle it with Mihai before building the parser beyond the spike's minimal schema.
- `docs/research.md`: competitors (Toolport, 1MCP, Docker MCP Gateway, ToolHive…), client behaviour facts, OAuth realities.

## Skills

Project skills live in `.agents/skills/`; `.claude/skills` is a symlink to it, so Claude and other agents see the same set. Claude: the Skill tool; others: read `.agents/skills/<name>/SKILL.md`.

| Skill | Load when |
|---|---|
| `plugbay-conventions` | any change here: layout, when code moves into a crate, naming, security and logging rules, TypeScript rules |
| `plugbay-rust` | before writing or reviewing Rust (house style, wins on conflicts) |
| `rust-best-practices` | with `plugbay-rust` (Apollo's handbook) |
| `verify-plugbay` | proving a change on the real CLI, daemon or gateway, before calling it done |
| `release` | cutting a release, bumping the version, signing, the Homebrew formula |
| `working-with-plans` | planning, recording a decision, resuming or closing out work |
