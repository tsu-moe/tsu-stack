import { type Config } from "drizzle-kit";
import { ENV } from "varlock/env";

export default {
  breakpoints: true,
  introspect: {
    casing: "preserve"
  },
  dbCredentials: {
    url: ENV.DATABASE_URL
  },
  dialect: "postgresql",
  out: "./migrations",
  schema: "./src/schema/index.ts",

  verbose: true
} satisfies Config;
