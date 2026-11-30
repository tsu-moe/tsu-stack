import { Hono } from "hono";
import { beforeEach, expect, it, vi } from "vite-plus/test";

import { honoLoggerMiddleware, type HonoLogVariables } from "#@/server/hono/index";
import { createLogger, initLogger, REQUEST_LOG_SAMPLING } from "#@/server/index";

const drain = vi.fn();
initLogger({ drain, sampling: REQUEST_LOG_SAMPLING, silent: true });
beforeEach(() => drain.mockClear());

it("preserves the request body and emits one audit with its replacement request ID", async () => {
  const requestId = "generated-request-id";
  const app = new Hono<HonoLogVariables>();
  app.use("/*", honoLoggerMiddleware({ drain, requestIdOptions: { generator: () => requestId } }));
  app.post("/users", async (c) => {
    const logger = c.get("log");
    logger.set({ account: { sequence: 123n }, service: "overridden" });
    logger.audit({
      action: "user.create",
      actor: { type: "user", id: "admin-1" },
      target: { type: "user", id: "user-1" },
      outcome: "success",
      changes: { after: { sequence: 123n } }
    });
    return c.text(await c.req.text(), 201);
  });

  const response = await app.request("/users", {
    method: "POST",
    headers: { "X-Request-Id": "invalid request id" },
    body: "body preserved"
  });

  expect(response.status).toBe(201);
  expect(await response.text()).toBe("body preserved");
  expect(response.headers.get("x-request-id")).toBe(requestId);
  expect(drain).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      request: expect.objectContaining({ requestId }),
      event: expect.objectContaining({
        requestId,
        status: 201,
        account: { sequence: "123" },
        service: "default",
        audit: expect.objectContaining({
          action: "user.create",
          actor: { type: "user", id: "admin-1" },
          target: { type: "user", id: "user-1" },
          outcome: "success",
          changes: { after: { sequence: "123" } }
        })
      })
    })
  );
});

it("redacts exception text and causes in standalone and Hono events", async () => {
  const privateText = "synthetic private diagnostic\nprivate parameter";
  const error = new TypeError(privateText, { cause: new Error(privateText) });
  const logger = createLogger({ operation: "user.sync" });
  logger.error(error);
  const event = logger.emit();
  expect(event).toMatchObject({
    level: "error",
    operation: "user.sync",
    error: { name: "TypeError", stack: expect.stringContaining("audit.test.ts") }
  });
  expect(JSON.stringify(event)).not.toMatch(/synthetic private diagnostic|private parameter/);

  const app = new Hono<HonoLogVariables>();
  app.use("/*", honoLoggerMiddleware());
  app.onError((_error, c) => c.body(null, 500));
  app.get("/failure", () => {
    throw error;
  });
  expect((await app.request("/failure")).status).toBe(500);
  expect(drain).toHaveBeenCalledTimes(2);
  expect(drain).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: expect.objectContaining({
        level: "error",
        path: "/failure",
        status: 500,
        error: expect.objectContaining({ name: "TypeError" })
      })
    })
  );
  expect(JSON.stringify(drain.mock.calls)).not.toMatch(/synthetic private diagnostic|private parameter/);
});
