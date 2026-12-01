import { stripVTControlCharacters } from "node:util";

import { Hono } from "hono";
import { expect, it, vi } from "vite-plus/test";

import { honoLogIngestionMiddleware } from "#@/server/hono/index";
import { initLogger } from "#@/server/index";

it("renders separate client branches while delivering the structured event to the configured drain", async () => {
  const consoleOutput = vi.spyOn(console, "debug").mockImplementation(() => {});
  const drain = vi.fn();
  const app = new Hono();
  app.post("/_logs/ingest", honoLogIngestionMiddleware());
  const clientTimestamp = "2026-01-01T00:00:00.000Z";
  const commitHash = "a".repeat(40);
  const client = {
    event: "ui.route.failed",
    level: "error",
    environment: "development",
    service: "web__client",
    mechanism: "router-boundary",
    error: {
      name: "TypeError",
      code: "UNEXPECTED_ERROR",
      message: "Unexpected exception",
      stack: "assets/dashboard-abcdefgh.js:15:9\nassets/router-ijklmnop.js:43:8"
    },
    componentStack: "at MatchInner\nat Dashboard"
  };

  try {
    initLogger({ env: { service: "server", environment: "development", commitHash }, drain });
    const response = await app.request("/_logs/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([{ event: { ...client, timestamp: clientTimestamp } }])
    });

    expect(response.status).toBe(204);
    expect(consoleOutput).toHaveBeenCalledOnce();
    const coloredOutput = consoleOutput.mock.calls[0]?.[0] ?? "";
    expect(coloredOutput).toContain("\u001B[36mINFO\u001B[39m \u001B[36m[server]\u001B[39m");
    expect(coloredOutput).toContain("\u001B[2m  ├─\u001B[22m \u001B[36mclient:\u001B[39m");
    expect(coloredOutput).toContain("\u001B[36msource:\u001B[39m client");
    const output = stripVTControlCharacters(coloredOutput);
    expect(output).toContain("  ├─ client:\n  │  ├─ event: ui.route.failed");
    expect(output).toContain("  │  ├─ error:\n  │  │  ├─ name: TypeError");
    expect(output).toContain(
      "  │  │  └─ stack:\n  │  │     assets/dashboard-abcdefgh.js:15:9\n  │  │     assets/router-ijklmnop.js:43:8"
    );
    expect(output).toContain("  │  ├─ componentStack:\n  │  │  at MatchInner\n  │  │  at Dashboard");
    expect(output).toMatch(/^  [├└]─ source: client$/m);
    expect(output).toContain("commitHash: " + commitHash);
    expect(drain).toHaveBeenCalledExactlyOnceWith({
      event: expect.objectContaining({ client: { ...client, clientTimestamp }, source: "client" })
    });
  } finally {
    consoleOutput.mockRestore();
  }
});
