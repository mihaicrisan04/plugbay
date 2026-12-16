# apps/gateway

The cloud service (package `plugbay-gateway`, axum on tokio): it will hold credentials, enroll devices and proxy MCP traffic. Today it only answers `GET /healthz`. What v1 is and the gateway's security rules: `docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md`.

- May depend on: `plugbay-router` and everything below it; `plugbay-testing` as a dev-dependency. Never on `apps/cli`.
- Depended on by: nothing. TypeScript reaches it only through `@plugbay/api-client`.

## Run and test

```sh
cargo test --locked -p plugbay-gateway
cargo run --locked -p plugbay-gateway -- --listen 127.0.0.1:8787 --log-level debug
curl -fsS http://127.0.0.1:8787/healthz
```

Listens on `127.0.0.1:8080` by default (`--listen` / `PLUGBAY_GATEWAY_LISTEN`), logs to stderr (`--log-level` / `PLUGBAY_GATEWAY_LOG`, a level or a `tracing` filter), stops cleanly on ctrl-c or SIGTERM.

## Rules

- It reuses the daemon's code (sessions, upstream pool, OAuth) through the crates, never by copying from `apps/cli`.
- Tokens and payloads are never logged; the audit log holds metadata only.
- Connect only to public https hosts; private and loopback upstreams stay on the local daemon. Upstream connections are never shared between users.
- A new endpoint's wire types go in `crates/protocol`, so `packages/api-client` can be generated from them.
