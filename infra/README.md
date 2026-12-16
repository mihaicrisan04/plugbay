# infra

Placeholder: no infrastructure is defined yet.

What will live here:

- hosting for `apps/gateway`: the service, Postgres, and a KMS key to encrypt tokens per user, in the EU
- a local stack (compose) with the gateway, Postgres, a fake OAuth provider and the echo MCP server, so an agent can exercise login, enrollment and a tool call end to end

Still open (docs/roadmap.md, "Open"): Fly in the EU with Postgres and a KMS, or AWS with Terraform. Leaning Fly.
