# plugbay-protocol

Wire types: the shim ↔ daemon socket protocol today, the gateway API next, and the source `packages/api-client` is generated from. Lowest layer: depends on no other plugbay crate.

Skeleton: no code yet. Code moves in from `apps/cli` in phase 2, when the gateway needs it (docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md).

## What moves in

From `apps/cli/src`:

- `protocol.rs`, split:
  - moves: `Hello`, `ControlRequest`, `ControlResponse`, `SessionStatus`, `StatusServer`, `StatusState` (and its `_meta` conversion), `version` / `Skew`
  - stays in `apps/cli`: `send_control`, `write_line`, `daemon_is_not_running` (the unix-socket client, which needs `Paths`)
- the small types `protocol.rs` borrows from higher modules, since nothing here may depend upward: `SessionPin` (`config.rs`), `ProjectHints` (`project.rs`), `ServerState` (`report.rs`)

## Used by

`apps/cli` (shim, daemon, `tools`/`call`) and `apps/gateway` (its HTTP API). The gateway is the second user; `packages/api-client` is generated from it.
