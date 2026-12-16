import { afterAll, expect, test } from "bun:test";
import { gatewayStatus } from "./index";

const gateway = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch: () => Response.json({ status: "ok", version: "0.3.2" }),
});

afterAll(() => gateway.stop());

test("gatewayStatus shows the version the gateway reports", async () => {
  expect(await gatewayStatus(gateway.url.href)).toBe("gateway 0.3.2: ok");
});
