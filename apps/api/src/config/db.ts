import {
  checkDatabaseConnection,
  closeDatabase,
  createDbClient,
  schema,
  type Database,
  type PostgresClient,
} from "@workspace/db";
import { env } from "./env.js";

export const { db, queryClient } = createDbClient(env.DATABASE_URL);

export {
  checkDatabaseConnection,
  closeDatabase,
  createDbClient,
  schema,
  type Database,
  type PostgresClient,
};
