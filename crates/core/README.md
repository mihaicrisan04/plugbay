# plugbay-core

The `plugbay.toml` hierarchy: loading, merging and resolving config, server identity, trust of executable config, project detection and the built-in registry. Depends on `plugbay-protocol`.

Skeleton: no code yet. Code moves in from `apps/cli` in phase 2, when the gateway needs it (docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md).

## What moves in

From `apps/cli/src`:

- `config.rs`, `config/file.rs`, `config/merge.rs`, `config/build.rs`, `config/urls.rs` (everything but `SessionPin`, which goes to `plugbay-protocol`)
- `project.rs` (everything but `ProjectHints`, which goes to `plugbay-protocol`)
- `trust.rs`
- `registry.rs` (the built-in servers). `registry/official.rs` and `registry/official/package.rs` stay in `apps/cli`: only `plugbay search` / `add --from` use them
- `paths.rs` and `paths/state_file.rs`
- `index.rs` (the session records each config it resolves, so it sits below `plugbay-router`)
- `secrets.rs`, split: the ref syntax and secret-shape checks (`SecretRef`, `parse_refs`, `contains_secret_ref`, `replace_refs`, `looks_secret`, `has_secret_*`, `redact`, …) move here, because config validation uses them. Resolving refs and the `keychain` module go to `plugbay-vault`
- `identity.rs`, split: `VerifiedAccounts`, `expected_account`, `expectation_failure`, `forget` and `identity/answer.rs` move here. The whoami check that calls an upstream (`spawn_check`) goes to `plugbay-router`

## Used by

`apps/cli` today; `plugbay-router` and through it `apps/gateway` next, which resolves the config a machine sends with each session.
