# v1: cloud gateway and monorepo (2026-12-16)

Decided with Mihai on 2026-12-16. Audience: developers with several machines, several clients and many repos. Order: the monorepo skeleton first, then tools on demand and the launch as already planned, then the cloud work.

## What v1 is

- Config stays in `plugbay.toml` files. Credentials and logins move to a hosted service, so one login works on every machine and in cloud agents
- **Custody:** the cloud holds the credentials. It is the only OAuth client and the only one that refreshes, so machines never race over a rotating refresh token
- **Two delivery modes, chosen per account** (recommended, not yet confirmed by Mihai):
  - `proxy` (default): MCP traffic goes through the gateway, which attaches the token. The machine holds nothing; revoking a device is instant
  - `direct`: the machine gets a short-lived access token and talks to the server itself, for client data that must not pass through a third party
- **A local daemon stays.** Stdio and localhost servers cannot run in the cloud; their secrets are handed to the machine. The daemon keeps resolving the config hierarchy and sends the result with each session
- **Enrolling a machine is a CLI command:** `plugbay cloud login` prints a code, Mihai approves it in a browser (passkey or 2FA), and the machine registers its own keypair. Every request is signed with it. Devices carry scopes (which accounts they may use), and a new device notifies the others
- **Login happens in the cloud:** `plugbay login <server>:<account>` opens a browser page; one fixed redirect and one hosted client document. This also covers providers that refuse per-machine clients (Figma, Google)
- **Cloud agents** matter for v1, by two routes: the plugbay binary inside the sandbox with a scoped, expiring token (same code path, the repo's files are honoured), and later a remote connector URL for claude.ai and ChatGPT fed by a config snapshot published from the CLI
- Solo accounts in v1; team sharing comes after

## Gateway security rules

- Tokens are encrypted per user under a KMS key and decrypted only in memory
- Tokens and payloads are never logged; the audit log holds metadata only
- Credentials stay bound to server identity plus account, now enforced server-side
- The gateway connects only to public https hosts; anything private or loopback stays on the local daemon
- Upstream connections are never shared between users
- Passkey or 2FA is required
- Host in the EU by default
- Accepted cost: a gateway breach exposes every proxied token, and client data in `proxy` mode passes through the service

## Monorepo layout

One public repo. Rust in one cargo workspace, TypeScript in one JS workspace.

```
apps/
  cli/          the plugbay binary: today's src/, tests/, examples/
  gateway/      cloud service: MCP gateway, API, device enrollment (Rust)
  web/          marketing site, from the plugbay-web repo with its history
  dashboard/    devices, accounts, audit log, the browser side of logins (TS)
crates/
  protocol/     wire types (shim, daemon, gateway API); source of the TS client
  core/         config hierarchy, merge, identity, registry
  vault/        credential store: keychain backend, cloud backend
  oauth/        OAuth client and metadata validation
  router/       sessions, upstream pool, tool routing; shared by daemon and gateway
  testing/      echo MCP server, fake OAuth provider, fixtures
packages/
  api-client/   generated from crates/protocol, never hand-edited
infra/  scripts/  docs/  .agents/skills/
Cargo.toml  package.json  mise.toml  t3.json  AGENTS.md  plugbay.toml
```

Rules:

- Dependencies point downward only: apps → `router` → `oauth`, `vault` → `core` → `protocol`. A check enforces it
- `cli` and `gateway` never import each other; what both need moves down into a crate
- TypeScript talks to Rust only through the generated client
- A crate gets real code when its second user appears. Until then it is a skeleton and the code stays in `apps/cli`
- The gateway is Rust because the daemon already is the router: it reuses sessions, the upstream pool and OAuth
- Skeleton in place (2026-12-16): every crate declares its downward edges before any code moves in (cargo's `unused_dependencies` lint allowed per crate until then); `scripts/check-deps.ts` (`mise run check:deps`, in CI) enforces these rules and fails on a crate missing from its layer table. The gateway is axum on tokio. `apps/web` stays out of the JS workspace until the subtree lands
- Site imported (2026-12-16): plugbay-web came in through `git subtree add --prefix=apps/web`, a merge commit that carries its 7 commits, so this branch must land with a merge commit, not a squash, or the site's history is lost. It is `@plugbay/web` in the bun workspace with one root `bun.lock` (same resolved versions as its old lock). It keeps its own `biome.jsonc` on biome 2.5.15 and the root `biome.json` skips it, because ultracite 7.12.4 does not load on biome 2.6 and ultracite 8 would mean source edits. husky and lint-staged are gone (`mise run check-changed` is the repo's equivalent), node is pinned in the root `mise.toml`, and its tasks are `web:dev`, `web:build` and `web:test`. `check:js` runs its lint, `astro check` and build; its playwright tests stay out of `check` because they need a browser download. `check:docs` skips paths git ignores and `apps/web/archive`. Vercel keeps deploying from the old repo until Mihai sets the project's root directory to `apps/web`

## Working in the repo with agents

- `t3.json`: Dev, Check and a Setup Worktree script that runs when T3 Code creates a worktree
- Every dev binary runs with its own `PLUGBAY_HOME` and a test vault. Agents working on plugbay use plugbay as their MCP, so a dev build must never touch the installed daemon or the keychain
- One command checks everything (`mise run check`), plus a changed-only variant
- Worktrees share no cargo build directory. `worktree:setup` seeds `target/debug` with an APFS clone of a sibling worktree's, minus this repo's own packages, so only those compile. A shared `build.build-dir` was tried on cargo 1.100.1 and rejected: unit hashes do not depend on the checkout path, so a second checkout reused the first one's fingerprints and test binaries and ran the other checkout's `plugbay`
- The whole stack runs locally (gateway, Postgres, fake OAuth provider, echo server), so an agent can exercise login, enrollment and a tool call end to end
- A short root `AGENTS.md` plus one per app and crate; project skills in `.agents/skills` modelled on the busu-cluj repo (conventions, `verify-plugbay`, `release`, `working-with-plans`)
- This file is split into a short roadmap and dated decision files under `docs/decisions/`
