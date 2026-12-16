# plugbay-router

Agent sessions, the shared upstream pool and tool routing (`server__tool`): what both the local daemon and the cloud gateway run. Depends on `plugbay-oauth` and `plugbay-vault`.

Skeleton: no code yet. Code moves in from `apps/cli` in phase 2, when the gateway needs it (docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md).

## What moves in

From `apps/cli/src`:

- `session.rs`, `session/enable.rs`, `session/login.rs`, `session/prompt.rs`, `session/render.rs`, `session/tools.rs`
- `upstream.rs`, `upstream/stdio.rs` (stdio upstreams only ever run on the local daemon; the gateway connects to public https hosts only)
- `report.rs` (server state and next steps, shared by `ls`, `doctor`, `plugbay__status` and the session instructions; it reads credentials, so it sits above `plugbay-vault`). `ServerState` itself goes to `plugbay-protocol`
- `identity.rs`, split: the whoami check against a connected upstream (`spawn_check` and what it calls) moves here. The stored labels and `identity/answer.rs` go to `plugbay-core`

Stays in `apps/cli`: `main.rs`, `logging.rs`, `daemon.rs` (the unix socket), `shim.rs` and `shim/`, `commands.rs` and `commands/`, `clients.rs` and `clients/`, `doctor.rs`, `registry/official.rs` and `registry/official/`.

## Used by

`apps/cli` (the daemon) today; `apps/gateway` next, for `proxy` mode (phase 4).
