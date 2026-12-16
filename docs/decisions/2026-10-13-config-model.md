# Config model

Exact syntax is open (see [config-schema.md](../config-schema.md)); these semantics are settled:

- Project file `plugbay.toml`, personal overrides `plugbay.local.toml` (gitignored), global `~/.config/plugbay/config.toml`. Config files never hold secrets (AWS CLI style split)
- Committed files may define servers, accounts (metadata only, e.g. region) and reusable bundles. A teammate cd-ing in is asked once to log in to any account they lack
- Resolution walks from `/` down to the project dir like mise: deeper wins, merged field by field, so "same server, other account" is a one-liner
- Disable an inherited server (`name = false`); `root = true` stops inheritance entirely (hard wall for client repos)
- Binding one server to two accounts is an error unless explicitly opted in, which then exposes both with account-prefixed tools
- Optional per-server tool filters (`tools` / `exclude_tools` globs). Servers are the main unit
- `[mcp]` inside `mise.toml` is a later experiment
