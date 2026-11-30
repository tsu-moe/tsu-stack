import { Hono } from "hono";

import { auth, generateAuthOpenApiSchema } from "@tsu-stack/auth/index";
import { ENV_SERVER } from "@tsu-stack/env/server/env";
import { REQUEST_ID_HEADER } from "@tsu-stack/logger";

import { CLIENT_IP_HEADER } from "#@/http/auth/constants/request-headers.constant";
import { type ServerAppEnv } from "#@/http/types/server-app.type";

export const authApp = new Hono<ServerAppEnv>();
authApp.on(["POST", "GET"], "/reference", (c) => {
  if (!ENV_SERVER.ENABLE_OPEN_API_DOCS) {
    return c.notFound();
  }

  return c.redirect(`${ENV_SERVER.VITE_SERVER_URL}/docs#auth-api-reference`, 301);
});

authApp.get("/open-api/generate-schema", async (c) => {
  if (!ENV_SERVER.ENABLE_OPEN_API_DOCS) {
    return c.notFound();
  }

  // Better Auth's built-in schema endpoint returns 404 behind this wildcard mount.
  const schema = await generateAuthOpenApiSchema();
  return c.json(schema);
});

authApp.on(["POST", "GET"], "/*", (c) =>
  auth.handler(withAuthRequestContext(c.req.raw, c.get("clientIp"), c.get("requestId")))
);

function withAuthRequestContext(request: Request, clientIp: string, requestId: string) {
  const headers = new Headers(request.headers);
  headers.set(CLIENT_IP_HEADER, clientIp);
  headers.set(REQUEST_ID_HEADER, requestId);
  return new Request(request, { headers });
}
