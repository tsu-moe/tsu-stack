import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { fixedWindowRateLimit } from "#@/http/libs/rate-limit.lib";
import { type ClientIpVariables } from "#@/http/types/client-ip.type";

function createApp() {
  const app = new Hono<{ Variables: ClientIpVariables }>();
  app.use("/*", async (c, next) => {
    c.set("clientIp", c.req.header("x-test-client-ip") ?? "unknown");
    await next();
  });
  app.use("/*", fixedWindowRateLimit({ limit: 2, windowMs: 60_000 }));
  app.get("/", (c) => c.text("ok"));
  return app;
}

describe("fixedWindowRateLimit", () => {
  afterEach(() => vi.useRealTimers());

  it("limits each client independently", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const app = createApp();
    const headers = { "x-test-client-ip": "192.0.2.1" };

    expect((await app.request("/", { headers })).status).toBe(200);
    const second = await app.request("/", { headers });
    expect(second.status).toBe(200);
    expect(second.headers.get("ratelimit-remaining")).toBe("0");

    const limited = await app.request("/", { headers });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");

    expect((await app.request("/", { headers: { "x-test-client-ip": "192.0.2.2" } })).status).toBe(200);
  });
});
