# @plugbay/dashboard

The web dashboard for plugbay cloud: devices (enrolled machines, their scopes, revoking one), accounts and their logins, the audit log, and the browser side of logins (approving `plugbay cloud login`, finishing an OAuth login the gateway started).

Placeholder: no framework is chosen yet, that is a product decision for later. `src/index.ts` only exercises the one bridge the dashboard may use, the gateway API through `@plugbay/api-client` (see `mise run check:deps`).
