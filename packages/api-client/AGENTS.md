# packages/api-client

`@plugbay/api-client`, the TypeScript client for the gateway API. How it will be generated: `README.md`.

- May depend on: nothing in the repo. It is generated from the wire types in `crates/protocol`.
- Depended on by: every JS app (`apps/dashboard` today). It is the only bridge from TypeScript to Rust (`mise run check:deps`).

## Run and test

```sh
bun run --filter @plugbay/api-client typecheck
bun run --filter @plugbay/api-client test
```

## Rules

- Generated, never hand-edited. Change the Rust types in `crates/protocol` and regenerate.
- Until the generator exists, `src/index.ts` is a hand-written placeholder mirroring `GET /healthz` of `apps/gateway`, marked as such in its header. Keep it in step with the gateway by hand until then.
