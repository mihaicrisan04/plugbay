---
name: working-with-plans
description: Where plans, decisions and the roadmap live in the plugbay repo and how they move — docs/roadmap.md for where things stand, dated files in docs/decisions/ for every decision. Use when starting a new piece of work, when asked to plan or research something, when a design decision is made or changed, when resuming work, or when closing work out after a PR.
---

# Working with plans

We separate planning from implementing: talk a problem through, research it, write the plan, and implement it later, possibly in another session. A plan must carry enough to resume cold. The global `write-plans` skill defines what a plan contains; this skill only says where things go here.

## Where things live

| What | Where |
|---|---|
| where things stand, v1 phases, next steps, open questions, the backlog waiting on Mihai | `docs/roadmap.md` |
| a decision and its reasons, as settled | `docs/decisions/YYYY-MM-DD-<slug>.md` |
| the open config file shape | `docs/config-schema.md` |
| competitors, client behaviour, OAuth realities | `docs/research.md` |
| how a release is cut (human) | `docs/releasing.md` |
| what moves into a skeleton crate | that crate's `README.md` |

No other plan files in the repo. Throwaway notes stay outside it (`/tmp`); anything worth keeping goes into a decision file or the roadmap before the session ends.

## Lifecycle

1. **Start:** read `docs/roadmap.md` and the decision files it indexes for the area. The work may already be decided.
2. **Plan:** write the plan per `write-plans`. Questions that only Mihai can answer go to the roadmap's "Open" list until he answers.
3. **Decide:** once Mihai settles it, record it as a new dated file in `docs/decisions/` (the date he decided, a short slug: `2026-12-16-v1-cloud-gateway-and-monorepo.md`) and add one line to the roadmap's Decisions table. Decisions made while implementing ("defaults Mihai can revisit") go in the same file under their own heading, saying so.
4. **Implement** on a branch from `origin/main` (`plugbay-conventions`).
5. **Close out in the same PR:** update the decision file with what shipped and what changed from the plan, move the roadmap item (strike it through with the version, `~~like this~~ (v0.3.0 …)`, as the roadmap does), and add follow-ups to "Next steps" or the decision file's known gaps.

## Conventions

- Decision text is the record: change a settled decision by adding a dated note or striking the old line through with why (`~~...~~ Dropped on 2026-10-17 (Mihai): ...`), never by silently rewriting it.
- Say who decided and when: "(Mihai, 2026-11-03)", "Mihai approved each".
- `AGENTS.md` files and code comments point at a decision file instead of repeating plan detail.
- `mise run check:docs` keeps links into `docs/` honest; a renamed decision file needs its links fixed in the same change.
