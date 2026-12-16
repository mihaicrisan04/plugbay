# plugbay-oauth

The OAuth client for remote MCP servers (discovery, PKCE, CIMD/DCR via rmcp, refresh) and validation of the endpoints a server advertises, which are hostile input. Depends on `plugbay-core`.

Skeleton: no code yet. Code moves in from `apps/cli` in phase 2, when the gateway needs it (docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md).

## What moves in

From `apps/cli/src`:

- `oauth.rs` (`start_login`, `authorized_client`, the loopback callback). It names `credentials::KeychainCredentialStore` today; that is a sideways edge to `plugbay-vault`, which the layers forbid, so the move makes it take rmcp's credential store trait and `plugbay-router` passes the vault's store in
- the url validation it relies on stays in `plugbay-core` (`config/urls.rs`)

## Used by

`apps/cli` today (`plugbay login`, the `<server>__login` tool); the gateway next, as the only OAuth client and the only one that refreshes (cloud custody).
