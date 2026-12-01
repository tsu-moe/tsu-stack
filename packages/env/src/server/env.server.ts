import process from "node:process";

import { createEnv } from "@t3-oss/env-core";
import "@tanstack/react-start/server-only";
import { isProduction } from "std-env";
import { z } from "zod";

import { TrustedProxiesSchema } from "#@/server/types/trusted-proxies.type";

console.debug("⏳ [ENV_SERVER] Loading environment variables...", {
  SOURCE_COMMIT: process.env.SOURCE_COMMIT,
  VITE_SERVER_URL: process.env.VITE_SERVER_URL,
  VITE_WEB_URL: process.env.VITE_WEB_URL
});

export const ENV_SERVER = createEnv({
  emptyStringAsUndefined: true,
  runtimeEnv: process.env,
  server: {
    VITE_SERVER_URL: isProduction ? z.url() : z.url().default("http://localhost:5000/server"),
    VITE_WEB_URL: isProduction ? z.url() : z.url().default("http://localhost:3000/web"),
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z
      .string()
      .min(32)
      .refine(
        (secret) =>
          !isProduction ||
          process.env.IS_BUILD === "true" ||
          !/^(replace-with-at-least-32-characters|replace_me_)/.test(secret),
        "Use a generated BETTER_AUTH_SECRET in production"
      ),
    BETTER_AUTH_TRUSTED_PROXIES: TrustedProxiesSchema,
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    SOURCE_COMMIT: z.string().min(1).default("unknown"),
    ENABLE_OPEN_API_DOCS: z.stringbool().default(false),
    IS_BUILD: z.stringbool().default(false)
  }
});

console.debug("✅ [ENV_SERVER] Successfully loaded environment variables.");
