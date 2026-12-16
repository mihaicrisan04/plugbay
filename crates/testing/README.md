# plugbay-testing

Test support for every crate and app: an echo MCP server, a fake OAuth provider and fixtures. Only ever a dev-dependency; `mise run check:deps` fails if anything depends on it as a normal or build dependency.

Skeleton: no code yet. Test support moves in from `apps/cli` in phase 2, when a second package's tests need it (docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md).

## What moves in

From `apps/cli`:

- `apps/cli/examples/echo_server.rs` (the stdio MCP server the end-to-end tests run per account), as a library function plus a binary target
- from `apps/cli/tests/end_to_end/main.rs`: `AnsweringClient` (a client that answers plugbay's elicitation prompts) and `spawn_unauthorized_http_server` (a 401 with a bearer challenge), the seed of the fake OAuth provider
- from `apps/cli/tests/end_to_end/waiting.rs`: the generic waits (a tool appearing, `tools/list_changed`). Helpers that drive the `plugbay` binary itself stay in `apps/cli/tests`
- `secrets::FAKE_JWT` (`apps/cli/src/secrets.rs`) and `Paths::for_test` (`apps/cli/src/paths.rs`) if a second crate's tests need them
- `apps/cli/tests/fixtures/registry/search.json` stays with `plugbay search` in `apps/cli`

The tests themselves (`apps/cli/tests/end_to_end/{live,upgrades,waiting}.rs`, `apps/cli/tests/export.rs`) stay in `apps/cli`: they drive the CLI binary.

## Used by

`apps/cli` tests today; `apps/gateway` tests next (an MCP tool call end to end through the gateway, a login against the fake provider).
