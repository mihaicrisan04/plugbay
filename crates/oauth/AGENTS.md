# crates/oauth

`plugbay-oauth`: the OAuth client for remote MCP servers and validation of the endpoints they advertise. A skeleton: no code yet. What moves in from `apps/cli`, and from which files: `README.md`.

- May depend on: `plugbay-core`, `plugbay-protocol`. Never `plugbay-vault` (same layer): take rmcp's credential store trait instead.
- Depended on by: `plugbay-router` and the apps through it.
- Test: `cargo test --locked -p plugbay-oauth`

## Rules

- Real code arrives only when its second user appears (the gateway, phase 2). Until then the code stays in `apps/cli`; move it with the split the README lists and update the README in the same change.
- The edges in `Cargo.toml` place the crate in the layers before any code uses them (`unused_dependencies` allowed until then). Any new edge must point downward (`mise run check:deps`).
- Every endpoint a server advertises is hostile input: validate scheme and host before any token is sent.
