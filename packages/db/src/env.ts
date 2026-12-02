import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { defineEnv, z, type ValidatedEnv } from "nviron";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRootEnvPath = path.resolve(currentDir, "../../../.env");
const apiEnvPath = path.resolve(currentDir, "../../../apps/api/.env");

dotenv.config({ quiet: true });
dotenv.config({ path: repoRootEnvPath, quiet: true });
dotenv.config({ path: apiEnvPath, quiet: true });

const DEV_DATABASE_URL =
  "postgresql://ontime:ontime_dev_password@localhost:5432/ontime";

export const dbEnvSchema = {
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (url) =>
        url.startsWith("postgresql://") || url.startsWith("postgres://"),
      { message: "Database URL must be PostgreSQL" },
    )
    .default(DEV_DATABASE_URL),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
};

export type DbEnv = ValidatedEnv<typeof dbEnvSchema>;

/**
 * Prevents production deployments from using the local Docker database default.
 */
export function assertProductionDbEnv(targetEnv: DbEnv): void {
  if (
    targetEnv.NODE_ENV === "production" &&
    targetEnv.DATABASE_URL === DEV_DATABASE_URL
  ) {
    throw new Error(
      "Production environment cannot use development default for: DATABASE_URL",
    );
  }
}

export const dbEnv = defineEnv(dbEnvSchema);

assertProductionDbEnv(dbEnv);
