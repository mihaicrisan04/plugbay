# crates/testing

`plugbay-testing`: test support: an echo MCP server, a fake OAuth provider, fixtures. A skeleton: no code yet. What moves in from `apps/cli`, and from which files: `README.md`.

- May depend on: any crate, never an app.
- Depended on by: any crate or app, only as a dev-dependency (`mise run check:deps` fails otherwise).
- Test: `cargo test --locked -p plugbay-testing`

## Rules

- Real code arrives only when a second package's tests need it (phase 2). Until then the code stays in `apps/cli`; move it with the split the README lists and update the README in the same change.
- Helpers that drive the `plugbay` binary itself stay in `apps/cli/tests`.
- Fixtures hold obviously fake values only (`test-token`), never a real token.
