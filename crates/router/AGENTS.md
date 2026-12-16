# crates/router

`plugbay-router`: agent sessions, the shared upstream pool and `server__tool` routing, run by both the daemon and the gateway. A skeleton: no code yet. What moves in from `apps/cli`, and from which files: `README.md`.

- May depend on: `plugbay-oauth`, `plugbay-vault` and everything below them.
- Depended on by: `apps/cli` and `apps/gateway`.
- Test: `cargo test --locked -p plugbay-router`

## Rules

- Real code arrives only when its second user appears (the gateway, phase 2). Until then the code stays in `apps/cli`; move it with the split the README lists and update the README in the same change.
- The edges in `Cargo.toml` place the crate in the layers before any code uses them (`unused_dependencies` allowed until then). Any new edge must point downward (`mise run check:deps`).
