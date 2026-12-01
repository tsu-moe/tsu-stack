import { type BetterAuthOptions } from "better-auth";

import { log } from "@tsu-stack/logger/server";

export const authLogger = {
  level: "warn",
  log(level, message: unknown, ...args: unknown[]) {
    if (level !== "warn" && level !== "error") return;

    // Better Auth can put an exception in either the message slot or the trailing arguments.
    const error = message instanceof Error ? message : args.find((arg) => arg instanceof Error);
    log[level]({
      event: level === "warn" ? "auth.provider.warned" : "auth.provider.failed",
      operation: "auth.handle",
      ...(typeof message === "string" && { message }),
      ...(error && { error })
    });
  }
} satisfies NonNullable<BetterAuthOptions["logger"]>;
