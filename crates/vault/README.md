# plugbay-vault

The credential store: OAuth logins, static tokens and secret refs, keyed by server identity plus account. Keychain backend today, a cloud backend beside it in phase 3. Depends on `plugbay-core`.

Skeleton: no code yet. Code moves in from `apps/cli` in phase 2, when the gateway needs it (docs/decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md).

## What moves in

From `apps/cli/src`:

- `vault.rs` (the single keychain item)
- `credentials.rs` (`KeychainCredentialStore`, `StaticToken`, `StoredLogin`)
- `secrets.rs`, split: resolving refs (`resolve`, `resolve_map`, `store_in_keychain`) and the `keychain` module move here. The ref syntax and secret-shape checks go to `plugbay-core`

## Used by

`apps/cli` through `plugbay-router` today; the gateway next, with the cloud backend (tokens encrypted per user under a KMS key).
