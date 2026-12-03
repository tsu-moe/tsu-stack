import { Hono } from "hono";
import { ENV } from "varlock/env";

import { createAuth, generateAuthOpenApiSchema } from "@tsu-stack/auth";
import { REQUEST_ID_HEADER } from "@tsu-stack/logger";

import { withClientIpHeaders } from "#@/http/libs/client-ip.lib";
import { type ServerAppEnv } from "#@/http/types/server-app.type";

export const authApp = new Hono<ServerAppEnv>();
authApp.on(["POST", "GET"], "/reference", (c) => {
  if (process.env.ENABLE_OPEN_API_DOCS !== "true") {
    return c.notFound();
  }

  return c.redirect(`${ENV.VITE_SERVER_URL}/docs#auth-api-reference`, 301);
});

authApp.get("/open-api/generate-schema", async (c) => {
  if (process.env.ENABLE_OPEN_API_DOCS !== "true") {
    return c.notFound();
  }

  // Better Auth's built-in schema endpoint returns 404 behind this wildcard mount.
  const schema = await generateAuthOpenApiSchema();
  return c.json(schema);
});

authApp.on(["POST", "GET"], "/*", (c) =>
  createAuth().handler(withAuthRequestContext(c.req.raw, c.get("clientIp"), c.get("requestId")))
);

function withAuthRequestContext(request: Request, clientIp: string, requestId: string) {
  const headers = withClientIpHeaders(request.headers, clientIp);
  headers.set(REQUEST_ID_HEADER, requestId);
  return new Request(request, { headers });
}
