---
name: verify-plugbay
description: How to prove a plugbay change on the real surface — which checks cover what, driving the dev CLI and daemon end to end against the echo server in an isolated home (ls, tools, call, logs, daemon start and stop), running the gateway and hitting /healthz, the evidence to report and the test baseline, and what cannot be verified locally. Use with the global `verify` skill before calling a change done, before a PR, or when Mihai asks to test it yourself.
---

# Verify plugbay

Rules and report format: the global `verify` skill. Safety: the root `AGENTS.md` (never the installed plugbay or its daemon, never the keychain). This skill is which proof a change needs and the exact commands.

## Pick the proof

| change | proof |
|---|---|
| anything | `mise run check` (or `mise run check-changed` while iterating; `check` before handing back) |
| CLI, daemon, shim, config resolution, sessions | the checks, plus the end-to-end run below on the dev binary |
| gateway | the checks, plus the gateway run below |
| TypeScript | `mise run check` covers lint, typecheck and `bun test` |
| docs, AGENTS.md, skills | `mise run check:docs` |
| release workflow, packaging | `mise run check` (actionlint, shellcheck); the rest is not verifiable here |

## What the checks cover

`mise run check` runs every `check:*` task, the same as CI:

- `check:fmt`: `cargo fmt --all --check`
- `check:clippy`, then `check:test`: clippy with `-D warnings`, then `cargo test --locked --workspace` (unit, end-to-end and export tests of the CLI, the gateway's test, the crates)
- `check:deps`: dependency directions (`scripts/check-deps.ts`)
- `check:docs`: links, repo paths and `mise run` tasks named in the docs (`scripts/check-docs.ts`)
- `check:js`: biome, `tsc`, `bun test` (scripts and workspace packages); for `apps/web` its own lint (`ultracite check`), `astro check` and `astro build`. Its playwright tests are `mise run web:test`, outside `check`
- `check:workflows` (actionlint) and `check:shell` (shellcheck)

CLI baseline: 449 unit, 55 end_to_end, 5 export tests. A change that moves code must keep those counts; report them:

```sh
cargo test --locked -p plugbay 2>&1 | grep -E "^\s+Running|^test result"
```

## CLI and daemon end to end

The dev CLI runs through `mise run cli`, which builds the checkout's binary and gives it its own `PLUGBAY_HOME` (`/tmp/plugbay-dev-<hash>`), a file vault, a fake `HOME`, and a `root = true` project in that home as its cwd. Without that project the CLI would resolve this worktree to the main checkout and read and write the real `plugbay.toml` files there. Notes:

- Set `PLUGBAY_DEV_NAME=<name>` when another agent may be using this worktree: it gets a dev home of its own, so neither wipes the other's.
- mise tasks run from the repo root, so a relative `-C` resolves there. `-C` into any checkout of this repo is refused; another project is a dir under `/tmp` with `root = true`.
- `plugbay trust` needs a TTY and has no `--yes`. The recipe avoids trust: echo goes in the dev global config, which is always trusted, and the project only pins it.
- Each run prints a `package.homepage` cargo warning (`redundant_homepage`, older than the monorepo move) and `dev-env: ...` lines on stderr; both are expected.

Run from the repo root, in one shell. The blocks chain: run them in order.

```sh
git rev-parse --short HEAD
mise run dev:reset
dev_home=$(mise run -q cli -- ls 2>&1 >/dev/null | sed -n 's/^dev-env: PLUGBAY_HOME=\([^ ,]*\).*/\1/p')
socket="$dev_home/state/daemon.sock"
lsof -t "$socket" 2>/dev/null || echo "no dev daemon running"
cargo build --quiet --locked -p plugbay --example echo_server
mise run -q cli -- add echo -- "$PWD/target/debug/examples/echo_server"
mise run -q cli -- use echo
mise run -q cli -- ls
mise run -q cli -- tools
mise run -q cli -- call echo__echo '{"text": "hi"}'
mise run -q cli -- call echo__whoami
lsof -t "$socket" 2>/dev/null
mise run -q cli -- logs -n 5
mise run -q cli -- stop
sleep 1
lsof -t "$socket" 2>/dev/null || echo "dev daemon stopped"
```

The `dev:reset` starts from an empty home (`add` refuses a name already in the catalog). Expect: `ls` shows `echo:default` as `ready` with only the dev global config and `<dev home>/project/plugbay.toml` in the merge order; `tools` lists `echo__echo`, `echo__whoami` and the `plugbay__*` tools; `call echo__echo` prints `hi`; `whoami` prints `account=unset cwd=/private<dev home>/home pid=<n>` (a global stdio server runs in `$HOME`; macOS shows `/tmp` canonicalised); `tools` starts the dev daemon, `lsof` on its socket prints its PID (this matches only the dev home's daemon, not ones `cargo test` starts), and `stop` ends it.

Then the daemon in the foreground with debug logs (the CLI commands use it rather than starting one). Its logs go to stderr only on a TTY; in the background they go to `<dev home>/state/daemon.log`, read with `mise run cli -- logs`:

```sh
mise run dev > /dev/null 2>&1 &
for _ in $(seq 150); do lsof -t "$socket" > /dev/null 2>&1 && break; sleep 0.2; done
lsof -t "$socket" 2>/dev/null
mise run -q cli -- call echo__echo '{"text": "foreground"}'
mise run -q cli -- logs -n 3
mise run -q cli -- stop
wait
lsof -t "$socket" 2>/dev/null || echo "dev daemon stopped"
mise run dev:reset
```

Accounts per project (`echo = "client-a"` with `[accounts.echo.client-a] env = { ECHO_ACCOUNT = "client-a" }` in the global config) are what the end-to-end sandbox sets up; read `Sandbox::new` in `apps/cli/tests/end_to_end/main.rs` for the shape.

Trust prompts, elicitation and the shim moving sessions between daemons are covered by the end-to-end tests (`apps/cli/tests/end_to_end/`), which drive an MCP client through the real binary; quote their results rather than reproducing them by hand.

## Gateway

```sh
cargo build --quiet --locked -p plugbay-gateway
target/debug/plugbay-gateway --listen 127.0.0.1:8787 &
gateway=$!
sleep 1
curl -fsS http://127.0.0.1:8787/healthz
kill "$gateway"; wait "$gateway"
```

Expect `{"status":"ok","version":"<workspace version>"}`, and on stderr `listening`, then `SIGTERM received, shutting down` and `stopped`.

## Evidence

- The commit (`git rev-parse --short HEAD`), the `mise run check` result and the three CLI test counts.
- The end-to-end output: `ls` status line, the `tools` list, the `call` answers, the daemon's PID while running and gone after `stop`.
- The installed daemon untouched: `pgrep -fl "/opt/homebrew/bin/plugbay daemon"` before and after with its start time (`ps -o pid,lstart,command -p <pid>`); list it, never signal it.
- Cleanup done: `mise run dev:reset`, temp dirs removed, every process you started stopped.

## Not verifiable here

GitHub Actions runs themselves (actionlint only lints them), macOS signing and notarization (the secrets live only in Actions), the Homebrew tap push and a real `brew upgrade`, the keychain prompt behaviour of a signed build, and real clients: Claude Code and Codex against the dev binary would mean registering it in their configs, which `setup` writes for the installed plugbay. Say which of these a change touches and that they were not run.
