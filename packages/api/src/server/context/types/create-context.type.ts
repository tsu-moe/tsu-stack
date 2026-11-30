import { type RequestLogger } from "@tsu-stack/logger/server";

export type CreateContextOptions = {
  logger: RequestLogger;
  requestHeaders: Headers;
  resolveSession?: boolean;
};
