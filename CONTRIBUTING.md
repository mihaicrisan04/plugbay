# Contributing

Issues and pull requests are welcome. For anything larger than a fix, open an issue first so we can agree on the approach.

## Repo layout

One repo, a cargo workspace and a bun workspace:

- `apps/cli`: the `plugbay` binary (everything that ships today)
- `apps/gateway`: the cloud gateway, a skeleton that answers `GET /healthz`
- `apps/web`: the marketing site (Astro); `mise run web:dev`, and `mise run web:test` for its browser tests, which `check` does not run
- `apps/dashboard`, `packages/api-client`: TypeScript, placeholders for now
- `crates/`: shared Rust crates, skeletons until a second user needs the code
- `docs/roadmap.md` and `docs/decisions/`: where things stand and every design decision

[AGENTS.md](AGENTS.md) has the full map and the dependency rules; each app and crate has its own `AGENTS.md`.

## Verify loop

Tools come from [mise](https://mise.jdx.dev) (`mise install`, then `bun install` for the JS workspace), Rust from rustup. Every change should pass what CI runs:

```sh
mise run check          # fmt, clippy, tests, dependency directions, doc links, JS lint/typecheck/tests, site build, GitHub workflows, shell scripts
mise run check-changed  # only what the changes against origin/main need
```

The end-to-end tests in `apps/cli/tests/` drive the real binary against `apps/cli/examples/echo_server.rs`, over real unix sockets.

## Debugging

- `mise run dev` runs the dev build's daemon in the foreground with debug logs, and `mise run cli -- ls` runs the dev CLI against it. Both use a home of their own under `/tmp` and a file instead of the keychain, so they never touch an installed plugbay; `mise run dev:reset` wipes that home. The CLI runs in a `root = true` project inside that home, so commands like `use` never edit a real `plugbay.toml`; `-C` into a checkout of this repo is refused, so point it at a dir under `/tmp` with `root = true`.
- `plugbay daemon --log-level debug` runs the daemon in the foreground. Otherwise it logs to `~/.local/state/plugbay/daemon.log`.
- `PLUGBAY_HOME=/tmp/somewhere` isolates config and state from your real setup. The tests use it.
- Inside an agent, the `plugbay__status` tool shows which servers and accounts were resolved and why any are missing.

Never paste real tokens or API keys into issues, test fixtures or logs.

## Style

Readability first, then performance. Reuse crates before writing abstractions. The house style lives in [`.agents/skills/plugbay-rust`](.agents/skills/plugbay-rust/SKILL.md); read it before writing Rust here. Design decisions are recorded in [`docs/decisions/`](docs/decisions/), and [`docs/roadmap.md`](docs/roadmap.md) says what comes next.
