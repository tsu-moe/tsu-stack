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

it("retains native exceptions and redacts sensitive values in standalone and Hono events", async () => {
  const message = "Cannot read properties of undefined (reading 'selectedProject')";
  const cause = Object.assign(
    new Error("Catalog connection to postgres://fixture:db-password@db.example.test/catalog failed"),
    { data: { value: "private-cause-payload" } }
  );
  const error = new TypeError(message, { cause });
  const logger = createLogger({ operation: "user.sync" });
  logger.error(error);
  const event = logger.emit();
  expect(event).toMatchObject({
    level: "error",
    operation: "user.sync",
    error: {
      name: "TypeError",
      message,
      stack: expect.stringContaining("audit.test.ts"),
      cause: {
        message: "Catalog connection to postgres://fixture:***@db.example.test/catalog failed",
        data: "[REDACTED]"
      }
    }
  });
  expect(event?.error).not.toHaveProperty("code");
  expect(JSON.stringify(event)).not.toContain("db-password");

  const app = new Hono<HonoLogVariables>();
  app.use("/*", honoLoggerMiddleware());
  app.onError((_error, c) => c.body(null, 500));
  app.get("/failure/:id", (c) => {
    c.get("log").set({
      operation: "user.sync",
      requestBody: { payload: "private-body-fixture" },
      authorization: "private-credential-fixture"
    });
    throw error;
  });
  const response = await app.request("/failure/private-id", { headers: { "x-request-id": "failure-request" } });
  expect(response.status).toBe(500);
  expect(response.headers.get("x-request-id")).toBe("failure-request");
  expect(drain).toHaveBeenCalledTimes(2);
  expect(drain).toHaveBeenLastCalledWith(
    expect.objectContaining({
      event: expect.objectContaining({
        level: "error",
        route: "/failure/:id",
        requestId: "failure-request",
        status: 500,
        error: expect.objectContaining({ name: "TypeError", message })
      })
    })
  );
  expect(JSON.stringify(drain.mock.calls)).not.toMatch(
    /db-password|private-cause-payload|private-id|private-body-fixture|private-credential-fixture/
  );
});

it("bounds oversized exception text while retaining the useful prefix", () => {
  vi.stubEnv("NODE_ENV", "production");
  try {
    const message = "Catalog sync exceeded its retry budget";
    const frame = "    at syncCatalog (/app/src/catalog.ts:42:17)";
    const error = new Error(message + " " + "x".repeat(6000));
    error.stack = message + "\n" + frame + "\n" + "y".repeat(6000);
    const logger = createLogger({ operation: "catalog.sync" });
    logger.error(error);
    expect(logger.emit()?.error).toMatchObject({
      message: (message + " ").padEnd(4095, "x") + "…",
      stack: (message + "\n" + frame + "\n").padEnd(4095, "y") + "…"
    });
  } finally {
    vi.unstubAllEnvs();
  }
});
