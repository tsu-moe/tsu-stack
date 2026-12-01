import { SmartCoercionHandlerPlugin } from "@orpc/json-schema";
import { getOpenAPIMeta } from "@orpc/openapi";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferenceHandlerPlugin } from "@orpc/openapi/plugins";
import { ORPCError, onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import {
  GetMethodCsrfProtectionHandlerPlugin,
  ResponseHeadersHandlerPlugin,
  RethrowHandlerPlugin
} from "@orpc/server/plugins";
import { ZodToJsonSchemaConverter } from "@orpc/zod";

import { appRouter } from "@tsu-stack/api/server";
import { type RequestLogger } from "@tsu-stack/logger/server";

import { serverConfig } from "#@/config/server.config";
import { rpcBasePath } from "#@/http/config/orpc-paths.config";
import { createOpenApiReferenceConfig } from "#@/orpc/config/openapi-reference.config";
import { ERROR_STATUS_MAP } from "#@/orpc/constants/error-status.constant";

export function createOrpcHandlers() {
  const openApiHandler = new OpenAPIHandler(appRouter, {
    errorStatusMap: ERROR_STATUS_MAP,
    interceptors: [
      (options) => {
        const { context, path, procedure } = options;
        context.logger.set({
          operation: "openapi.handle-procedure",
          route: serverConfig.basePath + (getOpenAPIMeta(procedure)?.path ?? "/" + path.join("/"))
        });
        return options.next();
      },
      onError((error, { context }) => {
        if (error instanceof ORPCError) recordProcedureError(context.logger, "openapi", error);
      })
    ],
    plugins: [
      new ResponseHeadersHandlerPlugin(),
      new SmartCoercionHandlerPlugin({
        converters: [new ZodToJsonSchemaConverter()]
      }),
      new OpenAPIReferenceHandlerPlugin(createOpenApiReferenceConfig()),
      new GetMethodCsrfProtectionHandlerPlugin(),
      new RethrowHandlerPlugin({
        filter: (error) => !(error instanceof ORPCError)
      })
    ]
  });

  const rpcHandler = new RPCHandler(appRouter, {
    errorStatusMap: ERROR_STATUS_MAP,
    interceptors: [
      (options) => {
        options.context.logger.set({
          operation: "rpc.handle-procedure",
          route: rpcBasePath + "/" + options.path.join("/")
        });
        return options.next();
      },
      onError((error, { context }) => recordProcedureError(context.logger, "rpc", error))
    ],
    plugins: [new GetMethodCsrfProtectionHandlerPlugin(), new ResponseHeadersHandlerPlugin()]
  });

  return { openApiHandler, rpcHandler };
}

function recordProcedureError(logger: RequestLogger, handler: "openapi" | "rpc", error: unknown) {
  logger.set({ handler });
  if (error instanceof ORPCError) {
    const status = Object.hasOwn(ERROR_STATUS_MAP, error.code) ? (ERROR_STATUS_MAP[error.code] ?? 500) : 500;
    if (status < 500) {
      logger.set({ failure: { code: error.code } });
      return;
    }
  }

  logger.error(error);
}
