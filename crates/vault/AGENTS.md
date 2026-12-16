# crates/vault

`plugbay-vault`: the credential store, keyed by server identity plus account (keychain today, a cloud backend in phase 3). A skeleton: no code yet. What moves in from `apps/cli`, and from which files: `README.md`.

- May depend on: `plugbay-core`, `plugbay-protocol`. Never `plugbay-oauth` (same layer).
- Depended on by: `plugbay-router` and the apps through it.
- Test: `cargo test --locked -p plugbay-vault`

## Rules

- Real code arrives only when its second user appears (the gateway, phase 2). Until then the code stays in `apps/cli`; move it with the split the README lists and update the README in the same change.
- The edges in `Cargo.toml` place the crate in the layers before any code uses them (`unused_dependencies` allowed until then). Any new edge must point downward (`mise run check:deps`).
- Tests use `PLUGBAY_INSECURE_TEST_VAULT`, never the keychain. Nothing here logs a secret value.
