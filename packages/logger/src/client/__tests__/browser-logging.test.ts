import { Hono } from "hono";
import { expect, it, vi } from "vite-plus/test";

import { initLog, log } from "#@/client/index";
import { honoLogIngestionMiddleware } from "#@/server/hono/index";
import { initLogger, REQUEST_LOG_SAMPLING } from "#@/server/index";

const browserVersion = "c".repeat(40);
const serverVersion = "d".repeat(40);

it("delivers a production browser TypeError through the evlog HTTP drain and Hono ingestion", async () => {
  const app = new Hono();
  const sink = vi.fn();
  app.post("/_logs/ingest", honoLogIngestionMiddleware());

  const send = vi.fn(async (url: string, init: RequestInit) => {
    const response = await app.request(url, init);
    expect(response.status).toBe(204);
    return response;
  });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", new EventTarget());
  vi.stubGlobal("fetch", send);
  try {
    initLog({
      environment: "production",
      version: browserVersion,
      batchedTransport: {
        drain: { endpoint: "https://api.example.test/_logs/ingest" },
        pipeline: { batch: { intervalMs: 20 } }
      },
      console: false,
      getRoute: () => "/dashboard/$projectId"
    });
    const message = "Cannot read properties of undefined (reading 'map')";
    const traceId = "0af7651916cd43dd8448eb211c80319c";
    const error = new TypeError(message);
    error.stack =
      "TypeError: " +
      message +
      "\n    at render (https://web.example.test/private-prefix/assets/view-abcdefgh.js?token=private-query:15:9)" +
      "\n    at run (https://web.example.test/reset/private-path:11:20)";
    log.error({
      error,
      event: "ui.render.failed",
      mechanism: "react-boundary",
      componentStack: "\n    at Dashboard",
      requestId: "causal-request",
      traceId
    });
    log.error({ error, event: "ui.unhandled.exception", mechanism: "window-error" });

    initLogger({
      env: { environment: "production", service: "server", version: serverVersion },
      sampling: REQUEST_LOG_SAMPLING,
      silent: true,
      drain: sink
    });
    await vi.waitFor(() => expect(sink).toHaveBeenCalledOnce());
    expect(send).toHaveBeenCalledOnce();
    const request = send.mock.calls[0]?.[1];
    expect(request).toMatchObject({ method: "POST", credentials: "omit" });
    expect(request?.body).not.toMatch(/private-query|private-prefix|private-path|web\.example\.test/);
    expect(sink).toHaveBeenCalledWith({
      event: expect.objectContaining({
        source: "client",
        level: "info",
        service: "server",
        environment: "production",
        version: serverVersion,
        client: expect.objectContaining({
          level: "error",
          service: "web__client",
          environment: "production",
          version: browserVersion,
          event: "ui.render.failed",
          route: "/dashboard/$projectId",
          mechanism: "react-boundary",
          requestId: "causal-request",
          traceId,
          componentStack: "at Dashboard",
          error: {
            code: "UNEXPECTED_ERROR",
            name: "TypeError",
            message,
            stack: "assets/view-abcdefgh.js:15:9"
          }
        })
      })
    });
  } finally {
    vi.unstubAllGlobals();
  }
});
