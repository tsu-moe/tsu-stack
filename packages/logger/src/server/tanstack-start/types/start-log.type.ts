import { type tanstackStartRequestLoggerMiddleware } from "#@/server/tanstack-start/libs/evlog-start.lib";
import { type LogFields } from "#@/server/types/request-log.type";
import { type RequestIdOptions } from "#@/shared/request-id/types/request-id.type";

export type LoggerMiddlewareOptions = {
  context?: LogFields;
  requestIdOptions?: RequestIdOptions;
  excludePaths?: string[];
};

declare module "@tanstack/react-start" {
  // @ts-expect-error - module augmentation to add our custom RouterAppContext to TanStack Router's createRouter generic
  type Register = {
    requestMiddleware: readonly [ReturnType<typeof tanstackStartRequestLoggerMiddleware>];
  };
}
