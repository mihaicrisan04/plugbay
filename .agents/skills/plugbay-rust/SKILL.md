---
name: plugbay-rust
description: Use for Rust implementation and review in Plugbay. Covers rmcp, async ownership, errors, logging and isolated tests.
---

# Rust in Plugbay

These local conventions take precedence over `rust-best-practices`. Follow the isolation and verification rules in the root AGENTS.md.

- Favor clear loops, matches and full names. Split by logical component using `thing.rs` and `thing/part.rs`. Avoid single-implementation traits, `mod.rs` and speculative optimizations.
- Add `anyhow` context at I/O and parse boundaries. Use `thiserror` when callers branch by error kind. Outside tests avoid panicking indexing, unwrap and expect. Propagate or log failures. Tell agents how to recover in tool errors.
- Use Tokio's filesystem/process APIs or `spawn_blocking` for blocking work including keychain access. Scope clones to the spawn. Drop locks before awaiting. Own and await or cancel tasks, or have them report failure. Time out upstream calls.
- Inspect the locked rmcp version under `~/.cargo/registry/src/`. Construct non-exhaustive models with constructors or defaults and field assignment. Implement `ServerHandler`, use `().serve(transport)` or `ClientHandler`, and send elicitation, roots and notifications through `context.peer`.
- Redact secrets even in Debug implementations. Use structured tracing (debug requests, info lifecycle, warn recoverable errors). Shim logs go to stderr, daemon logs to `~/.local/state/plugbay/daemon.log` and the foreground terminal.
- Keep behavior-named unit tests inline. Use `tempfile::TempDir` with `Paths::for_test` or `PLUGBAY_HOME`. Test keychain and 1Password parsing with fake values and no real side effects. Use insta snapshots for exact CLI output.

Use `cargo fmt --all` and the workspace checks in the root guide.
