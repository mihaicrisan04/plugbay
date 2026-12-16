# apps/cli

The `plugbay` binary (package `plugbay`): the stdio shim every agent runs, the daemon behind it, and every user command. All code that ships today lives here.

- May depend on: any crate in `crates/` (none yet; code moves down in phase 2, see each crate's README). Never on `apps/gateway`.
- Depended on by: nothing. What another app needs moves down into a crate first.

## Core ideas (decisions in `docs/decisions/`)

- **Hierarchy like mise:** walk from `/` to the project dir, deeper wins, merged field by field. `name = false` disables an inherited server, `root = true` stops inheritance. `plugbay.local.toml` holds personal overrides
- **Accounts are first-class:** the same server with different accounts per project (`posthog:client-a` vs `posthog:client-b`). Binding one server to two accounts is an error unless explicitly opted in. Wrong-account mix-ups are the #1 pain this exists to kill
- **Router, not a config generator:** each agent runs the `plugbay` stdio shim → unix socket → auto-started daemon that resolves config, shares upstream servers per (server identity, account), and passes tools through as `server__tool`
- **Project detection:** `CLAUDE_PROJECT_DIR` / explicit flag > MCP roots (hint only) > shim cwd (ignore `/`, `$HOME`) > global. Worktrees resolve config by git common dir
- **Config never holds secrets.** OAuth logins and static tokens (`plugbay login <server> --token`) live in the OS keychain; stdio env secrets are refs (`op://`, `keychain:`, `env:`, `fnox:`)
- **Credentials bind to server identity** (URL / OAuth issuer / stdio command hash) plus account, so a repo can't redirect a token by redefining a server name
- **Trust only for executable config** (stdio commands, secret refs) in project files: one in-agent prompt, `plugbay trust` as fallback, hashing only the executable parts so an edit to them asks again. Never trusted on sight: an agent can write files too. The global config is always trusted

## Stack

- Rust, tokio, `rmcp` 3.x (official SDK; the one Codex uses; full OAuth client incl. CIMD/DCR/refresh), `keyring` for the keychain, possibly `fnox-core` for secret refs
- Single binary: `plugbay connect` (shim), `plugbay daemon`, plus user commands (`ls`, `accounts`, `use`, `add`, `search`, `login`, `trust`, `migrate`, `doctor`, `setup`, `tools`, `call`, `restart`, `logs`; all take `-C <dir>`)

## Run and test just this part

```sh
cargo test --locked -p plugbay                       # unit, end_to_end and export tests
cargo test --locked -p plugbay --test end_to_end     # only the end-to-end tests
mise run cli -- ls                                   # the dev binary, isolated home and project (verify-plugbay)
```

The end-to-end tests in `tests/` drive the real binary against `examples/echo_server.rs` over real unix sockets, each in its own `PLUGBAY_HOME` and test vault. Baseline: 449 unit, 55 end_to_end, 5 export.

## Code map

Paths under `src/`:

- `main.rs` CLI · `shim.rs` (`connect`, daemon start, retire on upgrade) + `shim/{relay,conversation}.rs` (line relay and moving a session to a new daemon; what the shim tracks of the MCP conversation) → `daemon.rs` (socket, control, idle exit) → `session.rs` (one agent: refresh, upstream connects, routing, config watch) + `session/{enable,login,prompt,render,tools}.rs` (session pins, login stubs, trust/account prompts, instructions and status, built-in tools) → `upstream.rs` (shared upstream pool) + `upstream/stdio.rs` (process groups, message cap)
- `config.rs` + `config/{file,merge,build,urls}.rs` + `registry.rs` (built-in servers; `registry/official.rs`: the official MCP Registry client) + `project.rs`: resolution (catalog = global entries with `enabled = false`) · `index.rs`: every config directory seen, for commands that work from anywhere
- `secrets.rs`, `credentials.rs`, `vault.rs` (the single keychain item), `oauth.rs`, `trust.rs`, `identity.rs`: security and verified accounts
- `report.rs`: the one "what resolved here" model behind `ls`, `doctor`, `plugbay__status` and the session instructions · `protocol.rs`: shim ↔ daemon wire types · `paths.rs`, `logging.rs`
- `commands/`: `access.rs` (login/logout/trust), `inspect.rs` (ls/accounts/why), `pins.rs` (use/unuse/add/remove), `search.rs` (search, `add --from`), `live.rs` (tools/call through a real session, restart), `logs.rs` · `clients.rs` + `clients/{claude,codex,import,migrate,export}.rs`: native client configs, `setup`, `migrate`, `export` · `doctor.rs`

## Debugging

- `mise run dev` runs the dev daemon in the foreground with debug logs; `mise run cli -- <args>` runs the dev CLI against the same isolated home and test vault, never the installed plugbay or the keychain. `mise run dev:reset` wipes it.
- Outside those wrappers: `plugbay daemon --log-level debug` runs the daemon in the foreground; otherwise it logs to `<state>/daemon.log` (`~/.local/state/plugbay/daemon.log` for a real install). `PLUGBAY_HOME=/tmp/x` isolates config + state (tests use it).
- Agents can call the `plugbay__status` tool. `plugbay tools` / `plugbay call <server>__<tool>` show and run exactly what an agent in that directory gets; `plugbay logs -f` tails the daemon log.
- Inside this repo, plain `plugbay ls` resolves the main checkout (git common dir) and reads the real `plugbay.toml` files above it. `mise run cli` avoids that: it runs in a `root = true` project inside the dev home and refuses `-C` into a checkout of this repo; use a dir under `/tmp` with `root = true` for another project (`verify-plugbay`).

## Rules

- Load `plugbay-rust` and `rust-best-practices` before writing Rust here.
- Agents must be able to debug this: structured logs (`tracing`) from daemon and shim, a `--log-level` flag, and a way to run the daemon in the foreground.
- Test against real clients early: Claude Code and Codex are the v1 targets, T3 Code comes for free through them.
- Code moves to a crate only when its second user appears; the destination is listed in that crate's README.
