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
  const message = "Cannot read properties of undefined (reading 'selectedProject')";
  const error = new TypeError(message);
  const stack = [
    "TypeError: " + message,
    "    at handleClick (https://web.example.test/assets/view-abcdefgh.js?token=private-query:15:9)",
    "    at async https://web.example.test/assets/actions-ijklmnop.js:21:5",
    "    at dispatch (https://web.example.test/web/node_modules/.vite/deps/react-dom_client.js?v=private-query:65:4)"
  ].join("\n");
  error.stack = stack;

  const { report, requests } = await ingestBrowserDiagnostic(() => {
    window.dispatchEvent(new ErrorEvent("error", { error }));
  });

  expect(error.stack).toBe(stack);
  expect(requests.mock.calls[0]?.[1].body).not.toContain("private-query");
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
        name: "TypeError",
        message,
        stack: [
          "TypeError: " + message,
          "    at handleClick (https://web.example.test/assets/view-abcdefgh.js?[REDACTED]:15:9)",
          "    at async https://web.example.test/assets/actions-ijklmnop.js:21:5",
          "    at dispatch (https://web.example.test/web/node_modules/.vite/deps/react-dom_client.js?[REDACTED]:65:4)"
        ].join("\n")
      }
    }
  });
  expect(report.client).not.toHaveProperty("componentStack");
  expect(report.client.error).not.toHaveProperty("code");
});

it("preserves the original router error stack and React hierarchy independently through ingestion", async () => {
  class LoaderError extends Error {
    override name = "LoaderError";
    code = "LOADER_TIMEOUT";
  }
  const token = "ghp_" + "a".repeat(36);
  const error = new LoaderError("Project loader timed out for fixture@example.test using " + token);
  const stack = [
    "LoaderError: " + error.message,
    "loader@https://web.example.test/assets/dashboard-abcdefgh.js:17:11",
    "async*runLoader@https://web.example.test/assets/router-ijklmnop.js#private-query:43:8"
  ].join("\n");
  error.stack = stack;
  const componentStack = [
    "    at MatchInner (https://web.example.test/assets/router-ijklmnop.js#private-query:80:3)",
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
  });

  expect(error.stack).toBe(stack);
  const body = requests.mock.calls[0]?.[1].body;
  expect(body).not.toContain(token);
  expect(body).not.toMatch(/fixture@example\.test|private-query/);
  const message = "Project loader timed out for f***@***.test using ghp_***";
  expect(report.client).toMatchObject({
    event: "ui.route.failed",
    route,
    mechanism: "router-boundary",
    requestId: "causal-request",
    traceId: "0af7651916cd43dd8448eb211c80319c",
    componentStack:
      "    at MatchInner (https://web.example.test/assets/router-ijklmnop.js?[REDACTED]:80:3)\n    at Dashboard",
    error: {
      name: "LoaderError",
      code: "LOADER_TIMEOUT",
      message,
      stack: [
        "LoaderError: " + message,
        "loader@https://web.example.test/assets/dashboard-abcdefgh.js:17:11",
        "async*runLoader@https://web.example.test/assets/router-ijklmnop.js?[REDACTED]:43:8"
      ].join("\n")
    }
  });
});

it("keeps the router component stack when the exception has no JavaScript stack", async () => {
  const error = new Error("Dashboard loader did not return a result");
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
    componentStack: "    at MatchInner\n    at Dashboard",
    error: {
      name: "Error",
      message: "Dashboard loader did not return a result"
    }
  });
  expect(report.client.error).not.toHaveProperty("stack");
});

it("truncates oversized UTF-8 and escaped diagnostics within the browser event budget", async () => {
  const longText = '🧪\n\\"'.repeat(1500);
  const error = new Error("Dashboard exceeded its render budget " + longText);
  error.stack = "    at renderDashboard (https://web.example.test/assets/view-abcdefgh.js:8:3)\n" + longText;
  const { report, requests } = await ingestBrowserDiagnostic((log) => {
    log.error({
      event: "ui.render.failed",
      mechanism: "react-boundary",
      error,
      componentStack: "    at Dashboard\n" + longText
    });
  });
  const body = requests.mock.calls[0]?.[1].body;
  if (typeof body !== "string") throw new TypeError("Expected a JSON request body");
  expect(new TextEncoder().encode(body).byteLength).toBeLessThanOrEqual(4098);
  expect(report.client.error.message).toMatch(/^Dashboard exceeded its render budget [\s\S]+…$/u);
  expect(report.client.error.stack).toMatch(/^    at renderDashboard[\s\S]+…$/u);
  expect(report.client.componentStack).toMatch(/^    at Dashboard[\s\S]+…$/u);
});
