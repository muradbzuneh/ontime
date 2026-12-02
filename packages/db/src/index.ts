export {
  checkDatabaseConnection,
  closeDatabase,
  createDbClient,
  type Database,
  type PostgresClient,
} from "./client.js";
export * from "./schema/index.js";
export * as schema from "./schema/index.js";
