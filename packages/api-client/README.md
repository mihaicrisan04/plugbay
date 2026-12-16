# @plugbay/api-client

The TypeScript client for the gateway API, generated from the wire types in `crates/protocol`. The only package a JS app may depend on, so TypeScript reaches Rust through it alone (`mise run check:deps` enforces it).

Generated, never hand-edited. The generator is not built yet: today `src/index.ts` is a hand-written placeholder that mirrors `GET /healthz` of `apps/gateway`, marked as such in its header. It is replaced by generated output when `crates/protocol` gets its first gateway API types (phase 2).

How it will be generated (planned, not decided in detail): the Rust types in `crates/protocol` derive a schema (TypeScript types through a crate like `ts-rs` or `specta`, or an OpenAPI document the gateway serves), a `mise` task writes `src/` from it, and a check fails when the committed output is stale.
