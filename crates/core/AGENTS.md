# crates/core

`plugbay-core`: the `plugbay.toml` hierarchy: loading, merging, resolving, server identity, trust, project detection, the built-in registry. A skeleton: no code yet. What moves in from `apps/cli`, and from which files: `README.md`.

- May depend on: `plugbay-protocol`.
- Depended on by: `plugbay-vault`, `plugbay-oauth` and everything above them.
- Test: `cargo test --locked -p plugbay-core`

## Rules

- Real code arrives only when its second user appears (the gateway, phase 2). Until then the code stays in `apps/cli`; move it with the split the README lists and update the README in the same change.
- The edges in `Cargo.toml` place the crate in the layers before any code uses them (`unused_dependencies` allowed until then). Any new edge must point downward (`mise run check:deps`).
- Config resolution stays pure and sync; anything that reads the keychain or trust grants belongs higher up.
