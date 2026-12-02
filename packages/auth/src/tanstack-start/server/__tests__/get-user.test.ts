import { createServerEntry, getResponseHeaders, setCookie } from "@tanstack/react-start/server";
import { expect, it, vi } from "vite-plus/test";

import { getUser } from "#@/tanstack-start/server/get-user.server";

const getSession = vi.hoisted(() => vi.fn());

vi.mock("#@/server/auth", () => {
  return {
    createAuth: () => {
      return { api: { getSession } };
    }
  };
});

it("skips the auth session lookup during prerendering", async () => {
  vi.stubEnv("IS_BUILD", "true");
  getSession.mockClear();

  try {
    expect(await getUser()).toBeNull();
    expect(getSession).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
  }
});

it("preserves existing response cookies while forwarding every refreshed auth cookie", async () => {
  const headers = new Headers();
  headers.append("Set-Cookie", "session=refreshed; Path=/; HttpOnly");
  headers.append("Set-Cookie", "session-cache=refreshed; Path=/; HttpOnly");
  const user = { id: "user-1" };
  getSession.mockResolvedValue({ headers, response: { user } });

  const entry = createServerEntry({
    fetch: async () => {
      setCookie("theme", "dark", { path: "/" });
      const result = await getUser();
      const response = Response.json(result);
      for (const cookie of getResponseHeaders().getSetCookie()) {
        response.headers.append("Set-Cookie", cookie);
      }
      return response;
    }
  });

  const request = new Request("http://localhost/session", {
    headers: { Cookie: "session=original" }
  });
  const response = await entry.fetch(request);

  expect(await response.json()).toEqual(user);
  expect(response.headers.getSetCookie()).toEqual(
    expect.arrayContaining([
      "theme=dark; Path=/",
      "session=refreshed; Path=/; HttpOnly",
      "session-cache=refreshed; Path=/; HttpOnly"
    ])
  );
  expect(response.headers.getSetCookie()).toHaveLength(3);
  expect(getSession).toHaveBeenCalledWith({
    headers: request.headers,
    query: undefined,
    returnHeaders: true
  });
});
