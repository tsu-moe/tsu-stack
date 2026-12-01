import { dirname, join } from "node:path";

import "@tanstack/react-start/server-only";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { ENV_SERVER } from "@tsu-stack/env/server";
import { createLogger } from "@tsu-stack/logger/server";

import { MIGRATION_MAX_ATTEMPTS, MIGRATION_RETRY_DELAY_MS } from "#@/constants/migration.constant";
import { authRelations } from "#@/schema/auth.schema";
import { relations } from "#@/schema/relations/db.relation";

export * from "drizzle-orm/sql";

const client = postgres(ENV_SERVER.DATABASE_URL);

export const db = drizzle({
  client,
  relations: { ...relations, ...authRelations }
});

export async function checkIsDbReady(): Promise<boolean> {
  try {
    await db.execute(sql`SELECT 1`);
    return true;
  } catch {
    return false;
  }
}

let migrationFnCalled = false;

/**
 * Applies pending migrations once per production process and skips builds.
 * Place the `migrations` directory beside the server entry point.
 * Throws if the migrator still fails after retrying.
 */
export async function migrateDatabase(): Promise<void> {
  if (migrationFnCalled || ENV_SERVER.IS_BUILD || ENV_SERVER.NODE_ENV !== "production") {
    return;
  }

  migrationFnCalled = true;
  const log = createLogger({ operation: "database.migrate" });
  const migrationsFolder = join(dirname(process.argv[1] ?? import.meta.filename), "migrations");

  for (let attempt = 1; attempt <= MIGRATION_MAX_ATTEMPTS; attempt++) {
    try {
      await migrate(db, { migrationsFolder });
    } catch (error) {
      if (attempt === MIGRATION_MAX_ATTEMPTS) {
        log.error(error);
        log.outcome("database.migration.failed", {
          attempt,
          maxAttempts: MIGRATION_MAX_ATTEMPTS
        });
        log.emit();
        throw error;
      }

      await new Promise((resolve) => {
        setTimeout(resolve, MIGRATION_RETRY_DELAY_MS);
      });
      continue;
    }

    log.outcome("database.migration.completed", { attempt });
    log.emit();
    return;
  }
}
