import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createRouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeaders, getResponseHeader } from "@tanstack/react-start/server";

import { createAuth } from "@tsu-stack/auth";
import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";
import { readTraceContext, REQUEST_ID_HEADER, resolveRequestId, TRACEPARENT_HEADER } from "@tsu-stack/logger";
import { log } from "@tsu-stack/logger/client";
import { getTanstackStartRequestLogger } from "@tsu-stack/logger/server/tanstack-start";

import { type AppRouterClient } from "#@/client/tanstack-start/types/app-router-client.type";
import { appRouter } from "#@/server/routers/index";

const getORPCClient = createIsomorphicFn()
  .server(() =>
    createRouterClient(appRouter, {
      context: async () => {
        const headers = new Headers(getRequestHeaders());
        headers.set(REQUEST_ID_HEADER, getResponseHeader(REQUEST_ID_HEADER) ?? resolveRequestId(headers));
        if (!readTraceContext(headers)) {
          headers.delete(TRACEPARENT_HEADER);
          headers.delete("tracestate");
        }
        const session = await createAuth().api.getSession({ headers });
        return {
          logger: getTanstackStartRequestLogger(),
          requestHeaders: headers,
          session
        };
      }
    })
  )
  .client((): AppRouterClient => {
    const serverUrl = new URL(ENV_WEB_ISOMORPHIC.VITE_SERVER_URL);
    type ClientRequest = { requestId: string; traceId?: string; status?: number };
    const requests = new WeakMap<WeakKey, ClientRequest>();
    const link = new RPCLink({
      interceptors: [
        async (options) => {
          const context = { ...options.context };
          try {
            return await options.next({ ...options, context });
          } catch (error) {
            const request = requests.get(context);
            if (request && !(request.status && request.status >= 400 && request.status < 500)) {
              log.error({ error, event: "api.request.failed", mechanism: "rpc", ...request });
            }
            throw error;
          }
        }
      ],
      async fetch(url, options, { context }) {
        const headers = new Headers(options?.headers);
        const trace = readTraceContext(headers);
        if (!trace) {
          headers.delete(TRACEPARENT_HEADER);
          headers.delete("tracestate");
        }
        const request: ClientRequest = { requestId: resolveRequestId(headers), traceId: trace?.traceId };
        headers.set(REQUEST_ID_HEADER, request.requestId);
        requests.set(context, request);
        const response = await fetch(url, {
          ...options,
          credentials: "include",
          headers
        });
        request.status = response.status;
        const echoedId = response.headers.get(REQUEST_ID_HEADER);
        if (echoedId) request.requestId = resolveRequestId(response.headers, { generator: () => request.requestId });
        return response;
      },
      origin: serverUrl.origin,
      url: `${serverUrl.pathname.replace(/\/$/, "")}/rpc` as `/${string}`
    });

    return createORPCClient(link);
  });

export const client = getORPCClient();

export const orpc = createTanstackQueryUtils(client);
