# apps/web

The marketing site. Placeholder: it still lives in github.com/mihaicrisan04/plugbay-web, which keeps deploying until it moves here.

It moves in with its history through `git subtree add --prefix=apps/web <plugbay-web> main`. That creates a commit, which waits for the owner's go-ahead.

It is an Astro site run with bun, with its own setup: biome through ultracite, playwright tests, husky with lint-staged. When it lands, reconcile:

- add `apps/web` to `workspaces` in the root `package.json`, so it installs and is checked with the rest
- one `bun.lock` at the root; drop the site's own lockfile
- one lint config: the root `biome.json` or ultracite's, not both
- the Vercel project's root directory set to `apps/web`
- a node pin in `mise.toml` (astro), if bun alone does not run it
- husky at the repo root (git hooks are per repo), or dropped in favour of `mise run check`

Until then there is no `package.json` here, so this directory stays out of the JS workspace.
