import process from "node:process";

import { createEnv } from "@t3-oss/env-core";
import "@tanstack/react-start/server-only";
import { z } from "zod";

console.debug("⏳ [ENV_WEB_SERVER] Loading environment variables...", {
  SOURCE_COMMIT: process.env.SOURCE_COMMIT
});

export const ENV_WEB_SERVER = createEnv({
  emptyStringAsUndefined: true,
  runtimeEnv: process.env,
  server: {
    ENABLE_OPEN_API_DOCS: z.stringbool().default(false),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    SOURCE_COMMIT: z.string().min(1).default("unknown"),
    IS_BUILD: z.stringbool().default(false)
  }
});

console.debug("✅ [ENV_WEB_SERVER] Successfully loaded environment variables.");
