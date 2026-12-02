import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { defineEnv, z, type ValidatedEnv } from "nviron";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ quiet: true });
dotenv.config({ path: path.resolve(currentDir, "../.env"), quiet: true });
dotenv.config({ path: path.resolve(currentDir, "../../.env"), quiet: true });

export const envSchema = {
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  TZ: z.string().min(1).default("Africa/Addis_Ababa"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .optional(),

  API_PUBLIC_URL: z.string().url().default("http://localhost:4000"),
  CORS_ORIGINS: z
    .string()
    .min(1)
    .default("http://localhost:3000")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    ),

  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (url) =>
        url.startsWith("postgresql://") || url.startsWith("postgres://"),
      { message: "Database URL must be PostgreSQL" },
    )
    .default("postgresql://ontime:ontime_dev_password@localhost:5432/ontime"),
};

export type AppEnv = ValidatedEnv<typeof envSchema>;

export const env = defineEnv(envSchema);
