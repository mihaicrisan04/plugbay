# Vision and positioning

Decided in a grill session on 2026-10-13. Research behind it: [research.md](../research.md). The config file shape is still open: [config-schema.md](../config-schema.md).

## Vision

mise for MCP servers. You declare which MCP servers (and which account for each) a directory tree needs in small committable files. Every AI agent you run there gets exactly those servers, with credentials resolved securely on your machine. One setup, every agent, the right client account in the right repo.

Pain it solves, in order:

1. Wrong servers or accounts for a project (client mix-ups: client A's Sentry in client B's repo)
2. Configuring the same servers again in every agent
3. Tool bloat from servers a project doesn't need

Gap in the market (see research): nobody combines hierarchical committable config, first-class accounts per server, and one shared router for every agent. Toolport is closest but GUI-first, one profile per folder, accounts as duplicated servers.

## Positioning

- Open source, Apache-2.0, the cloud gateway included (Mihai, 2026-12-16; it used to say the hosted tier stays closed). Product ambition only if it proves value; the paid part is running the hosted service
- CLI-first, no GUI. Built fresh, borrowing ideas: Toolport (shim → daemon), 1MCP (per-project template instances, signed context), ToolHive (OAuth), mcpd (manifest vs secrets split)
- Validation: dogfood 2–4 weeks → 3–5 agency colleagues with multiple clients → public launch once it has saved a real client mix-up (that story is the launch post)

## Clients

- First-class in v1: Claude Code, Codex, T3 Code (T3 wraps the other two; user-scope `~/.claude.json` servers already reach T3's Claude sessions)
- Everything else best-effort through the same generic shim, no client-specific hacks until asked
