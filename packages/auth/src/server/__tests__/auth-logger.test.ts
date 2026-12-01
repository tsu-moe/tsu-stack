import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { beforeEach, expect, it, vi } from "vite-plus/test";

import { initLogger, REQUEST_LOG_SAMPLING } from "@tsu-stack/logger/server";

import { authLogger } from "#@/server/libs/auth-logger.lib";

const drain = vi.fn();
initLogger({
  env: { environment: "production", service: "web__server", version: "a".repeat(40) },
  drain,
  sampling: REQUEST_LOG_SAMPLING,
  silent: true
});
beforeEach(() => drain.mockClear());

it("logs provider messages and exceptions at their original severity", () => {
  const warning = "Rate limiting could not determine a client IP";
  const error = new TypeError("Session lookup failed for fixture@example.test");
  authLogger.log("warn", warning, { sessionToken: "private-session-value" });
  authLogger.log("error", "Failed to read session from database", error);
  authLogger.log("error", error);
  authLogger.log("error", "Failed to create session");

  expect(drain.mock.calls.map(([entry]) => entry.event)).toMatchObject([
    {
      level: "warn",
      event: "auth.provider.warned",
      operation: "auth.handle",
      message: warning,
      environment: "production",
      service: "web__server",
      version: "a".repeat(40)
    },
    {
      level: "error",
      event: "auth.provider.failed",
      message: "Failed to read session from database",
      error: {
        name: "TypeError",
        message: "Session lookup failed for f***@***.test",
        stack: expect.stringContaining("auth-logger.test.ts")
      }
    },
    {
      level: "error",
      event: "auth.provider.failed",
      error: { name: "TypeError", message: "Session lookup failed for f***@***.test" }
    },
    { level: "error", event: "auth.provider.failed", message: "Failed to create session" }
  ]);
  expect(JSON.stringify(drain.mock.calls)).not.toMatch(/fixture@example\.test|private-session-value/);
});

it("preserves the database exception and stack without logging bound session values", () => {
  const query = "Failed query: select * from session where token = $1";
  const error = new Error(query + "\nparams: private-session-value");
  const frame = "\n    at findSession (/app/session.js:34:8)";
  error.name = "DrizzleQueryError";
  error.stack = error.name + ": " + error.message + frame;

  vi.stubEnv("NODE_ENV", "production");
  try {
    authLogger.log("error", "Failed to read session from database", error);
  } finally {
    vi.unstubAllEnvs();
  }

  expect(drain).toHaveBeenCalledWith({
    event: expect.objectContaining({
      message: "Failed to read session from database",
      error: expect.objectContaining({
        name: "DrizzleQueryError",
        message: query + "\nparams: [REDACTED]",
        stack: error.name + ": " + query + "\nparams: [REDACTED]" + frame
      })
    })
  });
  expect(JSON.stringify(drain.mock.calls)).not.toContain("private-session-value");
  expect(error.stack).toContain("private-session-value");
});

it("keeps Better Auth's diagnosis of an untrusted callback and omits the submitted URL", async () => {
  const auth = betterAuth({
    baseURL: "https://example.test",
    secret: "0ca93d264d2ce5a81fb588efee4ef5c41176ec75b10d253b90568b3fb3409baa",
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    emailAndPassword: { enabled: true },
    advanced: { disableOriginCheck: false },
    logger: authLogger,
    telemetry: { enabled: false }
  });
  const response = await auth.handler(
    new Request("https://example.test/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://example.test" },
      body: JSON.stringify({
        email: "fixture@example.test",
        password: "test-password",
        callbackURL: "https://untrusted.example.test/private-reset-value?token=private-query-value"
      })
    })
  );
  expect(response.status).toBe(403);
  expect(drain).toHaveBeenCalledWith({
    event: expect.objectContaining({ level: "error", event: "auth.provider.failed", message: "Invalid callbackURL" })
  });
  expect(JSON.stringify(drain.mock.calls)).not.toMatch(
    /untrusted\.example\.test|private-reset-value|private-query-value/
  );
});
