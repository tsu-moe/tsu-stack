import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import type * as DbModule from "@tsu-stack/db";

vi.mock("@tsu-stack/db", async (importOriginal) => {
  const original = await importOriginal<typeof DbModule>();
  return { ...original, checkIsDbReady: vi.fn().mockResolvedValue(false) };
});

vi.mock("varlock/env", () => {
  return { ENV: process.env };
});

async function loadApp(enableOpenApiDocs = false) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("IS_BUILD", "true");
  vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:1/tsu-stack-test");
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-at-least-32-characters-long");
  vi.stubEnv("VITE_SERVER_URL", "http://localhost:3000/server");
  vi.stubEnv("VITE_WEB_URL", "http://localhost:3000");
  vi.stubEnv("ENABLE_OPEN_API_DOCS", String(enableOpenApiDocs));
  return import("#@/index");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

it("keeps every OpenAPI documentation endpoint private when docs are disabled", async () => {
  const { app } = await loadApp();
  const paths = [
    "/server/docs",
    "/server/openapi.json",
    "/server/docs/spec.json",
    "/server/auth/open-api/generate-schema",
    "/server/auth/reference"
  ];
  for (const path of paths) {
    expect((await app.request(path)).status).toBe(404);
  }
  expect((await app.request("/server/health/live")).headers.get("Link")).toBeNull();
});

it("publishes one OpenAPI document at both specification URLs when enabled", async () => {
  const { app } = await loadApp(true);
  const response = await app.request("/server/openapi.json");
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toMatch(/^application\/json(?:;|$)/i);
  const spec = await response.json();
  expect(spec.openapi).toMatch(/^3\.1\.\d+$/);
  expect(spec.servers).toContainEqual({ url: "http://localhost:3000/server" });
  expect(spec.components.securitySchemes.authCookie).toMatchObject({ in: "cookie", type: "apiKey" });
  expect(spec.paths["/health/live"].get).toMatchObject({
    operationId: "health.live",
    summary: expect.stringMatching(/\S/),
    security: [],
    responses: { 200: { content: { "application/json": { schema: expect.any(Object) } } } }
  });
  expect(spec.paths["/private/data"].get).toMatchObject({
    operationId: "private.data",
    security: [{ authCookie: [] }],
    responses: { 401: expect.any(Object) }
  });
  expect((await app.request("/server/private/data")).status).toBe(401);

  const legacy = await app.request("/server/docs/spec.json");
  expect(legacy.status).toBe(200);
  expect(await legacy.json()).toEqual(spec);
  const docs = await app.request("/server/docs");
  expect(docs.status).toBe(200);
  expect(docs.headers.get("Content-Type")).toMatch(/^text\/html(?:;|$)/i);
  const liveness = await app.request("/server/health/live");
  expect(liveness.headers.get("Link")).toContain('</server/openapi.json>; rel="service-desc"');
});

it("blocks cross-site navigation through the app's OpenAPI handler", async () => {
  const { app } = await loadApp();
  const response = await app.request("/server/health/live", {
    headers: { "sec-fetch-mode": "navigate", "sec-fetch-site": "cross-site" }
  });

  expect(response.status).toBe(403);
});

describe("error responses", () => {
  it("masks unexpected error messages", async () => {
    const { app } = await loadApp();
    app.get("/boom", () => {
      throw new Error('Failed query: select * from "user" where "email" = $1\nparams: victim@example.com');
    });

    const response = await app.request("/server/boom");

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ message: "Internal Server Error" });
  });

  it("returns 503 when the readiness database check fails", async () => {
    const { app } = await loadApp();

    const response = await app.request("/server/health/ready");

    expect(response.status).toBe(503);
    expect(response.headers.get("ratelimit-limit")).toBe("30");
    expect(await response.json()).toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      data: { checks: { database: { status: "unhealthy" } } }
    });
  });
});

describe("request correlation", () => {
  it("echoes a valid request ID and exposes it to the web origin", async () => {
    const { app } = await loadApp();

    const response = await app.request("/server/health/live", {
      headers: {
        origin: "http://localhost:3000",
        "x-request-id": "request-123"
      }
    });

    expect(response.headers.get("x-request-id")).toBe("request-123");
    expect(response.headers.get("access-control-expose-headers")).toContain("X-Request-Id");
  });

  it("passes the same validated request ID to Better Auth and the client", async () => {
    const { app } = await loadApp();
    const authModule = await import("@tsu-stack/auth");
    const auth = authModule.createAuth();
    const createAuth = vi.spyOn(authModule, "createAuth").mockReturnValue(auth);
    const handler = vi.spyOn(auth, "handler").mockResolvedValue(new Response(null, { status: 204 }));

    try {
      const response = await app.request("/server/auth/get-session", {
        headers: { "X-Request-Id": "invalid request id" }
      });

      const requestId = response.headers.get("X-Request-Id");
      expect(response.status).toBe(204);
      expect(requestId).toMatch(/^\S+$/);
      expect(handler.mock.calls[0]?.[0].headers.get("X-Request-Id")).toBe(requestId);
    } finally {
      handler.mockRestore();
      createAuth.mockRestore();
    }
  });
});

describe("operational rate limits", () => {
  it("applies the configured limit to browser log ingestion", async () => {
    const { app } = await loadApp();
    const response = await app.request("/server/_logs/ingest", {
      body: "[]",
      headers: { "content-type": "application/json" },
      method: "POST"
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("ratelimit-limit")).toBe("60");
  });

  it("applies the browser log body limit before the general request limit", async () => {
    const { app } = await loadApp();

    const response = await app.request("/server/_logs/ingest", {
      body: new Uint8Array(1024 * 1024 + 1),
      headers: { "content-type": "application/json" },
      method: "POST"
    });

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ message: "Log payload is too large" });
  });
});

it("skips session resolution for liveness and passes the session to protected procedures", async () => {
  const { app } = await loadApp();
  const authModule = await import("@tsu-stack/auth");
  const auth = authModule.createAuth();
  const createAuth = vi.spyOn(authModule, "createAuth").mockReturnValue(auth);
  const now = new Date();
  const getSession = vi.spyOn(auth.api, "getSession").mockResolvedValue({
    user: {
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      emailVerified: true,
      createdAt: now,
      updatedAt: now
    },
    session: {
      id: "session-1",
      userId: "user-1",
      token: "test-session-token",
      createdAt: now,
      updatedAt: now,
      expiresAt: now
    }
  });

  try {
    const headers = { cookie: "test-session-cookie=present" };
    const liveResponse = await app.request("/server/health/live", { headers });
    expect(liveResponse.status).toBe(200);
    expect(liveResponse.headers.get("ratelimit-limit")).toBeNull();
    const rpcLiveResponse = await app.request("/server/rpc/health/live/", { headers, method: "POST" });
    expect(rpcLiveResponse.status).toBe(200);
    expect(rpcLiveResponse.headers.get("ratelimit-limit")).toBeNull();
    expect(getSession).not.toHaveBeenCalled();

    const response = await app.request("/server/private/data", { headers });
    expect(response.status).toBe(200);
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(new Headers(getSession.mock.calls[0]?.[0]?.headers).get("cookie")).toBe(headers.cookie);
  } finally {
    getSession.mockRestore();
    createAuth.mockRestore();
  }
});

it("allows the evlog browser transport to preflight log ingestion", async () => {
  const { app } = await loadApp();
  const response = await app.request("/server/_logs/ingest", {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:3000",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type,traceparent,tracestate,x-evlog-source"
    }
  });

  expect(response.status).toBe(204);
  expect(response.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
  expect(response.headers.get("access-control-allow-headers")?.toLowerCase().split(/,\s*/)).toEqual(
    expect.arrayContaining(["content-type", "traceparent", "tracestate", "x-evlog-source"])
  );
});
