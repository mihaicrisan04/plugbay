# plugbay roadmap

plugbay is mise for MCP servers: small committable `plugbay.toml` files pick which MCP servers, and which account for each, a directory tree needs, and every agent started there gets exactly those through one global entry. The pain it kills first is the wrong client's account in the wrong repo. Open source (Apache-2.0, the cloud gateway included), CLI-first. Full text: [vision and positioning](decisions/2026-10-13-vision-and-positioning.md).

Decisions live in [decisions/](decisions/), one dated file per decision or group; this file only says where things stand and what comes next. How plans and decisions move: the `working-with-plans` skill.

## Where things stand

- v0.3.2 is released (`brew install mihaicrisan04/tap/plugbay`). What v0.1 to v0.3 shipped and what is still a known gap: [v0.1 implementation](decisions/2026-10-13-v0.1-implementation.md), [v0.2 direction](decisions/2026-10-15-v0.2-direction.md), [v0.3 plan](decisions/2026-11-03-v0.3.md)
- v1, the cloud gateway, is decided ([v1 decision](decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md)). Phase 1, the monorepo skeleton, is the current layout: the CLI in `apps/cli`, skeleton crates and apps beside it

## Phases

| # | What | Effort | Risk |
|---|---|---|---|
| 1 | Monorepo skeleton: move the CLI to `apps/cli`, tooling, skills, empty apps and crates. The CLI must not regress | Small | Low |
| 2 | Extract crates as the gateway needs them | Medium | Medium |
| 3 | Cloud foundation: accounts, CLI enrollment, vault, cloud logins, `direct` mode | Large | Medium |
| 4 | `proxy` mode through the gateway | Large | High |
| 5 | Cloud agents: sandbox binary, then the connector URL | Medium | Medium |
| 6 | Team sharing | Medium | Medium |

`direct` comes before `proxy` because stdio servers need secrets handed to the machine anyway, and it gives multi-machine login before the proxy exists.

## Next steps

1. ~~Release: tag, brew formula~~ (v0.3.0 shipped unsigned, 2026-11-11; main had all of v0.3 under 0.2.1, which was never tagged). Developer ID signing and notarization are wired into the release workflow (`packaging/macos/sign.sh`); they need the certificate and notarization key as secrets (docs/releasing.md), then the README's keychain note changes
2. Launch: awesome-mcp-servers (Aggregators), Show HN led by the wrong-account story, r/ClaudeAI and r/codex, a note on anthropics/claude-code#27302 (multi-account connectors, 400+ 👍)
3. Rest of roadmap 7 (curated stdio entries, `prune`, `self-update`); tools on demand (roadmap 6) is dropped
4. Real-service checks from the gaps list; ~~one shared "what resolved here" report model~~ (done, v0.3 step 1); Linux Secret Service edge cases
5. Side quest: PR to T3 Code wiring `onElicitation` into its Claude adapter so trust prompts work there

## Open

- Hosting: Fly in the EU with Postgres and a KMS (least work for one person) or AWS with Terraform (what Mihai knows). Leaning Fly
- JS workspace tool: bun assumed, since plugbay-web already uses it. Mihai's message about which toolchain to adopt was cut off
- Whether `direct` mode stays as a per-account option
- Pointing Vercel at `apps/web`: plugbay-web was imported on 2026-12-16, but the Vercel project still deploys from the old repo until Mihai sets its root directory to `apps/web` in this repo. The old repo gets archived after that

## Backlog: waiting on Mihai

macOS signing is parked until these are done (added 2026-10-17, updated 2026-12-16). Agents: remind Mihai when release work comes up.

- [ ] Developer ID Application certificate for team `QJLTVSB2G4`, exported as `.p12`
- [ ] App Store Connect API key (Team Keys, Developer role) for notarization: `.p8`, Key ID, Issuer ID
- [ ] Actions secrets `MACOS_CERTIFICATE_P12`, `MACOS_CERTIFICATE_PASSWORD`, `APPLE_API_KEY_P8`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID` (commands in docs/releasing.md)

Then, on the first signed release: check `codesign -dv` shows `TeamIdentifier=QJLTVSB2G4` on the brew-installed binary, confirm a second `brew upgrade` doesn't ask for the keychain again, and update the README's keychain note.

## Decisions

| File | What it settles |
|---|---|
| [2026-10-13-vision-and-positioning](decisions/2026-10-13-vision-and-positioning.md) | the pain plugbay solves, open source and CLI-first, which clients are first-class |
| [2026-10-13-config-model](decisions/2026-10-13-config-model.md) | the file hierarchy and merge semantics; the syntax itself is open in [config-schema.md](config-schema.md) |
| [2026-10-13-security](decisions/2026-10-13-security.md) | credentials keyed by server identity plus account, trust for executable config, OAuth client, keychain storage |
| [2026-10-13-runtime](decisions/2026-10-13-runtime.md) | shim, daemon, project detection, shared upstreams, `server__tool` names |
| [2026-10-13-v0.1-scope-stack-and-spike](decisions/2026-10-13-v0.1-scope-stack-and-spike.md) | what v0.1 holds, Rust over TypeScript, the spike slice |
| [2026-10-13-v0.1-implementation](decisions/2026-10-13-v0.1-implementation.md) | choices made while building v0.1, and the known gaps after it |
| [2026-10-15-v0.2-direction](decisions/2026-10-15-v0.2-direction.md) | definitions, pins and credentials split; bound tokens, catalog, index, migrate, verified accounts, the single vault item |
| [2026-10-17-hardening](decisions/2026-10-17-hardening.md) | no trust on sight, serialised refreshes, background connects, account switches need the human |
| [2026-11-03-naming-and-site](decisions/2026-11-03-naming-and-site.md) | the name stays, `plug` / `pb` aliases, a small website |
| [2026-11-03-v0.3](decisions/2026-11-03-v0.3.md) | one report model, registry `search` / `add`, `tools` / `call` / `logs` / `restart`, daemon upgrades without `plugbay stop` |
| [2026-11-03-export](decisions/2026-11-03-export.md) | `export` to `.mcp.json` / `.vscode/mcp.json` without leaking secrets |
| [2026-12-16-v1-cloud-gateway-and-monorepo](decisions/2026-12-16-v1-cloud-gateway-and-monorepo.md) | cloud custody of credentials, `proxy` and `direct` modes, gateway security rules, the monorepo layout and how agents work in it |
