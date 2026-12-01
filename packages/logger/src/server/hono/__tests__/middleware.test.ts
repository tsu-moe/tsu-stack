import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { honoLogIngestionMiddleware, honoLoggerMiddleware, type HonoLogVariables } from "#@/server/hono/index";
import { initLogger, REQUEST_LOG_SAMPLING } from "#@/server/index";

const drain = vi.fn();
initLogger({
  drain,
  env: { environment: "production", service: "server" },
  sampling: REQUEST_LOG_SAMPLING,
  silent: true
});

const app = new Hono();
app.post("/_logs/ingest", honoLogIngestionMiddleware());

function payload(event = {}) {
  return {
    event: {
      environment: "production",
      event: "ui.render.failed",
      level: "warn",
      service: "web__client",
      timestamp: "2026-01-01T00:00:00.000Z",
      version: "a".repeat(40),
      ...event
    }
  };
}

it("retains route templates and keeps raw path parameters out of request logs", async () => {
  drain.mockClear();
  const routes = new Hono();
  routes.use("/*", honoLoggerMiddleware());
  routes.get("/accounts/:id", (c) => c.body(null, 429));
  routes.get("/auth/*", (c) => c.body(null, 429));
  const traceId = "0af7651916cd43dd8448eb211c80319c";
  const traceparent = "00-" + traceId + "-b7ad6b7169203331-01";

  const cases = [
    ["/accounts/private-account-id", "/accounts/:id"],
    ["/auth/reset-password/private-reset-token", "/auth/*"]
  ] as const;
  for (const [url, template] of cases) {
    const response = await routes.request(url, {
      headers: {
        "x-request-id": "test-request-id",
        referer: "https://example.test/reset-password/private-referrer-token",
        "x-reset-token": "private-header-token",
        traceparent
      }
    });
    expect(response.status).toBe(429);
    expect(drain).toHaveBeenLastCalledWith({
      event: expect.objectContaining({ path: template, route: template, status: 429, traceId }),
      request: { method: "GET", path: template, requestId: "test-request-id" },
      headers: { "x-request-id": "test-request-id" }
    });
  }
  expect(JSON.stringify(drain.mock.calls)).not.toMatch(
    /private-account-id|private-reset-token|private-referrer-token|private-header-token|b7ad6b7169203331/
  );
});

it("forwards valid trace context, strips malformed context, and samples expected responses", async () => {
  drain.mockClear();
  const routes = new Hono();
  const traceparent = "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01";
  routes.use("/*", honoLoggerMiddleware());
  routes.get("/pass", (c) =>
    c.json({
      traceparent: c.req.header("traceparent") ?? null,
      tracestate: c.req.header("tracestate") ?? null
    })
  );
  routes.get("/declined", () => {
    throw new HTTPException(403);
  });
  const valid = await routes.request("/pass", { headers: { traceparent } });
  const malformed = await routes.request("/pass", {
    headers: { traceparent: "invalid", tracestate: "vendor=private" }
  });
  const denied = await routes.request("/declined");
  expect(await valid.json()).toEqual({ traceparent, tracestate: null });
  expect(await malformed.json()).toEqual({ traceparent: null, tracestate: null });
  expect(denied.status).toBe(403);
  expect(drain).not.toHaveBeenCalled();
});

it("keeps named outcomes and leaves excluded routes able to use the scoped logger", async () => {
  drain.mockClear();
  const routes = new Hono<HonoLogVariables>();
  routes.use("/*", honoLoggerMiddleware({ exclude: ["/probe"] }));
  routes.get("/probe", (c) => {
    c.get("log").outcome("probe.completed");
    return c.body(null, 204);
  });
  routes.post("/orders", (c) => {
    c.get("log").outcome("order.created", { order: { id: "order-1" } });
    return c.body(null, 201);
  });
  const probe = await routes.request("/probe", { headers: { "X-Request-Id": "probe-1" } });
  expect(probe.status).toBe(204);
  expect(probe.headers.get("X-Request-Id")).toBe("probe-1");
  expect((await routes.request("/orders", { method: "POST" })).status).toBe(201);
  expect(drain).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      event: expect.objectContaining({ event: "order.created", status: 201, order: { id: "order-1" } })
    })
  );
});

describe("honoLogIngestionMiddleware", () => {
  beforeEach(() => drain.mockClear());

  it("redacts nested diagnostics submitted directly to ingestion and keeps client severity separate", async () => {
    const key = "sk_live_" + "a".repeat(24);
    const response = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([
        payload({
          audit: { action: "user.create", actor: { type: "user", id: "forged" }, outcome: "success" },
          mechanism: "react-boundary",
          error: {
            name: "TypeError",
            message: "Could not verify private-message@example.test",
            stack:
              "at view (https://example.test/assets/index-abcdefgh.js?token=private-query:8:10)\n" +
              "at load (https://example.test/assets/index-abcdefgh.js:4:1) " +
              key
          },
          componentStack:
            "at Dashboard (https://example.test/assets/index-abcdefgh.js?token=private-query:22:5)\n" + "    at Parent",
          level: "fatal",
          route: "/{-$locale}/sign-in/",
          version: "a".repeat(40),
          status: 200,
          user: { id: "forged" }
        })
      ])
    });

    expect(response.status).toBe(204);
    expect(drain).toHaveBeenCalledExactlyOnceWith({
      event: expect.objectContaining({
        level: "info",
        source: "client",
        client: {
          clientTimestamp: "2026-01-01T00:00:00.000Z",
          environment: "production",
          error: {
            name: "TypeError",
            message: "Could not verify p***@***.test",
            stack:
              "at view (https://example.test/assets/index-abcdefgh.js?[REDACTED]:8:10)\n" +
              "at load (https://example.test/assets/index-abcdefgh.js:4:1) sk_live_***"
          },
          componentStack: "at Dashboard (https://example.test/assets/index-abcdefgh.js?[REDACTED]:22:5)\n    at Parent",
          event: "ui.render.failed",
          level: "fatal",
          mechanism: "react-boundary",
          service: "web__client",
          route: "/{-$locale}/sign-in/",
          version: "a".repeat(40),
          status: 200
        }
      })
    });
    expect(drain.mock.calls[0]?.[0]?.event).not.toHaveProperty("audit");
    const emitted = JSON.stringify(drain.mock.calls);
    expect(emitted).not.toMatch(/private-query|private-message|forged/);
    expect(emitted).not.toContain(key);
  });

  it("rejects a chunked body larger than 64 KiB", async () => {
    const bytes = new TextEncoder().encode(JSON.stringify([payload({ note: "x".repeat(70_000) })]));
    const response = await app.request(
      new Request("http://localhost/_logs/ingest", {
        method: "POST",
        headers: { "content-type": "application/json", "transfer-encoding": "chunked" },
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(bytes.subarray(0, 40_000));
            controller.enqueue(bytes.subarray(40_000));
            controller.close();
          }
        }),
        duplex: "half"
      } as RequestInit & { duplex: string })
    );

    expect(response.status).toBe(413);
    expect(drain).not.toHaveBeenCalled();
  });

  it("rejects unsupported media types", async () => {
    const plain = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify([payload()])
    });

    expect(plain.status).toBe(415);
    expect(drain).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const response = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "["
    });

    expect(response.status).toBe(400);
    expect(drain).not.toHaveBeenCalled();
  });

  it("rejects invalid batches without accepting any events", async () => {
    const oversizedBatch = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Array.from({ length: 16 }, () => payload()))
    });
    const invalidEvent = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([payload(), { event: { level: "info" } }])
    });
    const oversizedEvent = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([
        payload({ mechanism: "window-error", error: { name: "Error", message: "x".repeat(4096) } })
      ])
    });

    expect(oversizedBatch.status).toBe(422);
    expect(invalidEvent.status).toBe(422);
    expect(oversizedEvent.status).toBe(422);
    expect(drain).not.toHaveBeenCalled();
  });

  it.each([undefined, "local-dev"])(
    "accepts production telemetry without a usable release SHA (%s)",
    async (version) => {
      const response = await app.request("/_logs/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify([payload({ version })])
      });
      expect(response.status).toBe(204);
      expect(drain).toHaveBeenCalledExactlyOnceWith({
        event: expect.objectContaining({ client: expect.objectContaining({ environment: "production" }) })
      });
      expect(drain.mock.calls[0]?.[0]?.event.client.version).toBeUndefined();
    }
  );

  it("acknowledges routine client events without emitting them", async () => {
    const response = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([payload({ level: "info" })])
    });
    expect(response.status).toBe(204);
    expect(drain).not.toHaveBeenCalled();
  });
});
