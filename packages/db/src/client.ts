import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { dbEnv } from "./env.js";
import * as schema from "./schema/index.js";

export type PostgresClient = postgres.Sql;

/**
 * Creates a PostgreSQL query client and typed Drizzle ORM instance.
 */
export function createDbClient(
  connectionString: string = dbEnv.DATABASE_URL,
  options?: { max?: number },
) {
  const queryClient = postgres(connectionString, {
    max: options?.max ?? dbEnv.DB_POOL_MAX,
  });

  const db = drizzle(queryClient, { schema });

  return { db, queryClient };
}

const defaultClient = createDbClient();

export const queryClient = defaultClient.queryClient;
export const db = defaultClient.db;
export type Database = typeof db;

/**
 * Verifies PostgreSQL connectivity with a lightweight `SELECT 1` probe.
 */
export async function checkDatabaseConnection(
  targetDb: Database = db,
): Promise<boolean> {
  await targetDb.execute(sql`SELECT 1`);
  return true;
}

/**
 * Gracefully drains and closes the underlying PostgreSQL connection pool.
 */
export async function closeDatabase(
  client: PostgresClient = queryClient,
): Promise<void> {
  await client.end({ timeout: 5 });
}
