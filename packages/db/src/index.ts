import "@tanstack/react-start/server-only";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { ENV_SERVER } from "@tsu-stack/env/server";

import { authRelations } from "#@/schema/auth.schema";
import { relations } from "#@/schema/relations/db.relation";

export * from "drizzle-orm/sql";

export function createDb() {
  const client = postgres(ENV_SERVER.DATABASE_URL, {
    max: 1
  });

  return drizzle({
    client,
    relations: { ...relations, ...authRelations }
  });
}

export async function checkIsDbReady(): Promise<boolean> {
  try {
    await createDb().execute(sql`SELECT 1`);
    return true;
  } catch {
    return false;
  }
}
