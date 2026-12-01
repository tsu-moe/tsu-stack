import { Hono } from "hono";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { type log as browserLog } from "#@/client/index";
import { honoLogIngestionMiddleware } from "#@/server/hono/index";

const browserOrigin = "https://web.example.test";
const browserVersion = "c".repeat(40);
const serverVersion = "d".repeat(40);
const route = "/dashboard/$projectId";

type CaptureError = (log: typeof browserLog) => void;

async function ingestBrowserDiagnostic(capture: CaptureError) {
  vi.resetModules();
  const { initLog, log } = await import("#@/client/index");
  const { initLogger, REQUEST_LOG_SAMPLING } = await import("#@/server/index");
  const app = new Hono();
  const sink = vi.fn();
  app.post("/_logs/ingest", honoLogIngestionMiddleware());

  const send = vi.fn(async (url: string, init: RequestInit) => app.request(url, init));
  vi.stubGlobal("window", Object.assign(new EventTarget(), { location: new URL(browserOrigin) }));
  vi.stubGlobal("document", new EventTarget());
  vi.stubGlobal("fetch", send);

  initLog({
    environment: "production",
    version: browserVersion,
    batchedTransport: {
      drain: { endpoint: "https://api.example.test/_logs/ingest" },
      pipeline: { batch: { intervalMs: 20 } }
    },
    console: false,
    getRoute: () => route
  });
  capture(log);

  initLogger({
    env: { environment: "production", service: "server", version: serverVersion },
    sampling: REQUEST_LOG_SAMPLING,
    silent: true,
    drain: sink
  });
  await vi.waitFor(() => expect(sink).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledOnce();
  expect(await send.mock.results[0]?.value).toHaveProperty("status", 204);
  expect(send.mock.calls[0]?.[1]).toMatchObject({ method: "POST", credentials: "omit" });
  return { requests: send, report: sink.mock.calls[0]?.[0].event };
}

afterEach(() => vi.unstubAllGlobals());

it("preserves multiple JavaScript frames from a window error through ingestion", async () => {
  const message = "Cannot read properties of undefined (reading 'map')";
  const error = new TypeError(message);
  const stack = [
    "TypeError: " + message,
    "    at handleClick (https://web.example.test/private-prefix/assets/view-abcdefgh.js?token=private-query:15:9)",
    "    at async https://web.example.test/private-prefix/assets/actions-ijklmnop.js:21:5",
    "    at dispatch (https://web.example.test/web/node_modules/.vite/deps/react-dom_client.js?v=private-query:65:4)",
    "    at redirect (https://web.example.test/reset/private-path:11:20)",
    "external@https://other.example.test/src/private-path.ts:12:21"
  ].join("\n");
  error.stack = stack;

  const { report, requests } = await ingestBrowserDiagnostic(() => {
    window.dispatchEvent(new ErrorEvent("error", { error }));
  });

  expect(error.stack).toBe(stack);
  expect(requests.mock.calls[0]?.[1].body).not.toMatch(/private-query|private-prefix|private-path|example\.test/);
  expect(report).toMatchObject({
    source: "client",
    level: "info",
    service: "server",
    environment: "production",
    version: serverVersion,
    client: {
      level: "error",
      service: "web__client",
      version: browserVersion,
      event: "ui.unhandled.exception",
      route,
      mechanism: "window-error",
      error: {
        code: "UNEXPECTED_ERROR",
        name: "TypeError",
        message,
        stack: [
          "assets/view-abcdefgh.js:15:9",
          "assets/actions-ijklmnop.js:21:5",
          "node_modules/.vite/deps/react-dom_client.js:65:4"
        ].join("\n")
      }
    }
  });
  expect(report.client).not.toHaveProperty("componentStack");
});

it("preserves the original router error stack and React hierarchy independently through ingestion", async () => {
  const error = new Error("private exception details");
  const stack = [
    "Error: private exception details",
    "loader@https://web.example.test/web/src/routes/%7B-$locale%7D/(root-layout)/(auth)/dashboard/index.tsx?tsr-split=loader:17:11",
    "async*runLoader@https://web.example.test/web/node_modules/.vite/deps/@tanstack_react-router.js?v=private-query:43:8"
  ].join("\n");
  error.stack = stack;
  const componentStack = [
    "    at MatchInner (https://web.example.test/web/node_modules/.vite/deps/@tanstack_react-router.js:80:3)",
    "    at Dashboard"
  ].join("\n");

  const { report, requests } = await ingestBrowserDiagnostic((log) => {
    log.error({
      error,
      event: "ui.route.failed",
      mechanism: "router-boundary",
      route,
      componentStack,
      requestId: "causal-request",
      traceId: "0af7651916cd43dd8448eb211c80319c"
    });
    window.dispatchEvent(new ErrorEvent("error", { error }));
  });

  expect(error.stack).toBe(stack);
  expect(requests.mock.calls[0]?.[1].body).not.toMatch(/private exception details|private-query|example\.test/);
  expect(report.client).toMatchObject({
    event: "ui.route.failed",
    route,
    mechanism: "router-boundary",
    requestId: "causal-request",
    traceId: "0af7651916cd43dd8448eb211c80319c",
    componentStack: "at MatchInner (node_modules/.vite/deps/@tanstack_react-router.js:80:3)\nat Dashboard",
    error: {
      name: "Error",
      message: "Unexpected exception",
      stack: [
        "src/routes/{-$locale}/(root-layout)/(auth)/dashboard/index.tsx:17:11",
        "node_modules/.vite/deps/@tanstack_react-router.js:43:8"
      ].join("\n")
    }
  });
});

it("keeps the router component stack when the exception has no JavaScript stack", async () => {
  const error = new Error("Unexpected exception");
  error.stack = undefined;

  const { report } = await ingestBrowserDiagnostic((log) => {
    log.error({
      error,
      event: "ui.route.failed",
      mechanism: "router-boundary",
      componentStack: "    at MatchInner\n    at Dashboard"
    });
  });

  expect(report.client).toMatchObject({
    mechanism: "router-boundary",
    componentStack: "at MatchInner\nat Dashboard",
    error: {
      name: "Error",
      code: "UNEXPECTED_ERROR",
      message: "Unexpected exception"
    }
  });
  expect(report.client.error).not.toHaveProperty("stack");
});
