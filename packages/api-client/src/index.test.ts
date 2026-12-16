import { afterAll, expect, test } from "bun:test";
import { getHealth } from "./index";

const gateway = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch: (request) =>
    new URL(request.url).pathname === "/healthz"
      ? Response.json({ status: "ok", version: "0.3.2" })
      : new Response("not found", { status: 404 }),
});

afterAll(() => gateway.stop());

test("getHealth reads the gateway's /healthz body", async () => {
  expect(await getHealth(gateway.url.href)).toEqual({
    status: "ok",
    version: "0.3.2",
  });
});
