# crates/protocol

`plugbay-protocol`: wire types (shim ↔ daemon today, the gateway API next). A skeleton: no code yet. What moves in from `apps/cli`, and from which files: `README.md`.

- May depend on: no other plugbay crate (lowest layer).
- Depended on by: `plugbay-core` and everything above it; `packages/api-client` is generated from it.
- Test: `cargo test --locked -p plugbay-protocol`

## Rules

- Real code arrives only when its second user appears (the gateway, phase 2). Until then the code stays in `apps/cli`; move it with the split the README lists and update the README in the same change.
- The edges in `Cargo.toml` place the crate in the layers before any code uses them (`unused_dependencies` allowed until then). Any new edge must point downward (`mise run check:deps`).
- Every type here is a wire contract: new fields need a serde default, so older peers still parse (see `ControlResponse` in the v0.3 decisions).
