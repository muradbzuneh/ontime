import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";

export type PostgresClient = postgres.Sql;

/**
 * Creates a PostgreSQL query client and typed Drizzle ORM instance.
 */
export function createDbClient(
  connectionString: string,
  options?: { max?: number },
) {
  const queryClient = postgres(connectionString, {
    max: options?.max ?? 10,
  });

  const db = drizzle(queryClient, { schema });

  return { db, queryClient };
}

export type Database = ReturnType<typeof createDbClient>["db"];

/**
 * Verifies PostgreSQL connectivity with a lightweight `SELECT 1` probe.
 */
export async function checkDatabaseConnection(
  targetDb: Database,
): Promise<boolean> {
  await targetDb.execute(sql`SELECT 1`);
  return true;
}

/**
 * Gracefully drains and closes the underlying PostgreSQL connection pool.
 */
export async function closeDatabase(client: PostgresClient): Promise<void> {
  await client.end({ timeout: 5 });
}
