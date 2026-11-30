import { createMiddleware } from "hono/factory";
import { z } from "zod";

import { CLIENT_IP_HEADER } from "#@/http/auth/constants/request-headers.constant";
import { type ClientIpVariables } from "#@/http/types/client-ip.type";

export function clientIpMiddleware() {
  return createMiddleware<{ Variables: ClientIpVariables }>(async (c, next) => {
    c.set("clientIp", resolveClientIp(c.req.header("cf-connecting-ip")));
    await next();
  });
}

export function withClientIpHeaders(headers: HeadersInit, clientIp: string) {
  const verifiedHeaders = new Headers(headers);
  verifiedHeaders.set(CLIENT_IP_HEADER, clientIp);
  return verifiedHeaders;
}

export function resolveClientIp(address: string | undefined) {
  const normalized = address?.trim();
  if (!normalized) return "unknown";

  return z.union([z.ipv4(), z.ipv6()]).safeParse(normalized).success ? normalized : "unknown";
}
