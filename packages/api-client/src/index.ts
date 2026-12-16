// PLACEHOLDER, hand-written until the generator exists. This file will be replaced by output
// generated from crates/protocol and must then never be edited by hand (see ../README.md).
// It mirrors apps/gateway/src/main.rs: `GET /healthz`.

/** The body of the gateway's `GET /healthz`. */
export type Health = {
  status: "ok";
  version: string;
};

/** Asks the gateway at `baseUrl` (e.g. `http://127.0.0.1:8080`) whether it is up. */
export async function getHealth(baseUrl: string): Promise<Health> {
  const response = await fetch(new URL("/healthz", baseUrl));
  if (!response.ok) {
    throw new Error(`gateway health check failed: HTTP ${response.status}`);
  }
  return (await response.json()) as Health;
}
