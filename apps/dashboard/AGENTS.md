# apps/dashboard

`@plugbay/dashboard`, the web dashboard for plugbay cloud. A placeholder: no framework is chosen yet (a product decision for Mihai). What it will hold: `README.md`.

- May depend on: `@plugbay/api-client` only, for every call to the gateway. Never on Rust code or another app.
- Depended on by: nothing.

## Run and test

```sh
bun run --filter @plugbay/dashboard typecheck
bun run --filter @plugbay/dashboard test
```

## Rules

- bun, never npm/pnpm/yarn; stage `package.json` and `bun.lock` together. Lint is biome (`bun run lint` at the root).
- `src/index.ts` is a placeholder that only proves the bridge; replace it when the framework is chosen.
