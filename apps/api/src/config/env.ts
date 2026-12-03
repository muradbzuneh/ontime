import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { defineEnv, z, type ValidatedEnv } from "nviron";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ quiet: true });
dotenv.config({ path: path.resolve(currentDir, "../.env"), quiet: true });
dotenv.config({ path: path.resolve(currentDir, "../../.env"), quiet: true });

const optionalNonEmptyString = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  });

const platformSettlementAccountSchema = z.object({
  provider: z.string().trim().min(1),
  accountName: z.string().trim().min(1),
  accountNumber: z.string().trim().min(1),
  instructions: z.string().trim().optional(),
});

export type PlatformSettlementAccount = z.infer<
  typeof platformSettlementAccountSchema
>;

const DEFAULT_PLATFORM_ACCOUNTS_JSON = JSON.stringify([
  {
    provider: "CBE",
    accountName: "ontime.et",
    accountNumber: "1000000000000",
  },
]);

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
    .default("postgresql://ontime:ontime_dev_password@localhost:5433/ontime"),

  BETTER_AUTH_SECRET: z
    .string()
    .min(32)
    .default("dev-only-better-auth-secret-change-in-production-32chars"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),

  GOOGLE_CLIENT_ID: optionalNonEmptyString,
  GOOGLE_CLIENT_SECRET: optionalNonEmptyString,

  // S3-compatible object storage (MinIO locally; R2 / AWS S3 in production)
  S3_ENDPOINT: z
    .string()
    .optional()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed === "" ? undefined : (trimmed ?? "http://localhost:9000");
    })
    .refine(
      (value) => value === undefined || z.string().url().safeParse(value).success,
      { message: "S3_ENDPOINT must be a valid URL when provided" },
    ),
  S3_REGION: z.string().min(1).default("us-east-1"),
  S3_BUCKET: z.string().min(1).default("ontime-uploads"),
  S3_ACCESS_KEY_ID: z.string().min(1).default("ontime_minio"),
  S3_SECRET_ACCESS_KEY: z.string().min(1).default("ontime_minio_secret"),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  S3_PUBLIC_BASE_URL: z
    .string()
    .url()
    .default("http://localhost:9000/ontime-uploads"),

  // Security & QR signing
  QR_SIGNING_SECRET: z
    .string()
    .min(16)
    .default("dev-only-qr-signing-secret-change-in-production"),

  // Platform settlement bank details shown to Cafe Admins
  PLATFORM_SETTLEMENT_ACCOUNTS_JSON: z
    .string()
    .default(DEFAULT_PLATFORM_ACCOUNTS_JSON)
    .transform((raw, ctx) => {
      try {
        const parsed: unknown = JSON.parse(raw);
        const result = z
          .array(platformSettlementAccountSchema)
          .min(1)
          .safeParse(parsed);
        if (!result.success) {
          ctx.addIssue({
            code: "custom",
            message:
              "PLATFORM_SETTLEMENT_ACCOUNTS_JSON must be a non-empty array of settlement accounts.",
          });
          return z.NEVER;
        }
        return result.data;
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "PLATFORM_SETTLEMENT_ACCOUNTS_JSON must be valid JSON.",
        });
        return z.NEVER;
      }
    }),
};

export type AppEnv = ValidatedEnv<typeof envSchema>;

export const env = defineEnv(envSchema);
