import dotenv from "dotenv";
import { defineEnv, z } from "nviron";

dotenv.config({ quiet: true });

const DEV_DATABASE_URL =
  "postgresql://ontime:ontime_dev_password@localhost:5432/ontime";
const DEV_BETTER_AUTH_SECRET =
  "dev-only-better-auth-secret-change-in-production-32chars";
const DEV_QR_SIGNING_SECRET =
  "dev-only-qr-signing-secret-change-in-production-32chars";

const optionalNonEmptyString = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  });

const booleanEnv = (defaultValue: "true" | "false") =>
  z
    .enum(["true", "false"])
    .default(defaultValue)
    .transform((value) => value === "true");

const settlementAccountSchema = z.object({
  provider: z.string().min(1),
  accountName: z.string().min(1),
  accountNumber: z.string().min(1),
});

const settlementAccountsJsonSchema = z
  .string()
  .default(
    '[{"provider":"CBE","accountName":"ontime.et","accountNumber":"1000000000000"}]',
  )
  .transform((raw, ctx) => {
    try {
      const parsedJson: unknown = JSON.parse(raw);
      const result = z.array(settlementAccountSchema).safeParse(parsedJson);
      if (!result.success) {
        ctx.addIssue({
          code: "custom",
          message:
            "PLATFORM_SETTLEMENT_ACCOUNTS_JSON must be an array of { provider, accountName, accountNumber }",
        });
        return z.NEVER;
      }
      return result.data;
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "PLATFORM_SETTLEMENT_ACCOUNTS_JSON must be valid JSON",
      });
      return z.NEVER;
    }
  });

const envSchema = {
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

  DATABASE_URL: z.string().url().default(DEV_DATABASE_URL),

  BETTER_AUTH_SECRET: z.string().min(32).default(DEV_BETTER_AUTH_SECRET),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),

  GOOGLE_CLIENT_ID: optionalNonEmptyString,
  GOOGLE_CLIENT_SECRET: optionalNonEmptyString,

  RESEND_API_KEY: optionalNonEmptyString,
  EMAIL_FROM: z.string().min(1).default("ontime.et <noreply@ontime.et>"),

  S3_ENDPOINT: z.string().url().default("http://localhost:9000"),
  S3_REGION: z.string().min(1).default("us-east-1"),
  S3_BUCKET: z.string().min(1).default("ontime-uploads"),
  S3_ACCESS_KEY_ID: z.string().min(1).default("ontime_minio"),
  S3_SECRET_ACCESS_KEY: z.string().min(1).default("ontime_minio_secret"),
  S3_FORCE_PATH_STYLE: booleanEnv("true"),
  S3_PUBLIC_BASE_URL: z
    .string()
    .url()
    .default("http://localhost:9000/ontime-uploads"),

  QR_SIGNING_SECRET: z.string().min(32).default(DEV_QR_SIGNING_SECRET),

  VAPID_PUBLIC_KEY: optionalNonEmptyString,
  VAPID_PRIVATE_KEY: optionalNonEmptyString,
  VAPID_SUBJECT: z.string().min(1).default("mailto:support@ontime.et"),

  PLATFORM_SETTLEMENT_ACCOUNTS_JSON: settlementAccountsJsonSchema,
};

export type AppEnv = ReturnType<typeof parseEnv>;

/**
 * Validates environment variables via `nviron` and enforces production secret checks.
 */
export function parseEnv(source?: Record<string, unknown>) {
  const parsed = defineEnv(envSchema, source ? { source } : undefined);

  if (parsed.NODE_ENV === "production") {
    const insecureFields: string[] = [];

    if (parsed.DATABASE_URL === DEV_DATABASE_URL) {
      insecureFields.push("DATABASE_URL");
    }
    if (parsed.BETTER_AUTH_SECRET === DEV_BETTER_AUTH_SECRET) {
      insecureFields.push("BETTER_AUTH_SECRET");
    }
    if (parsed.QR_SIGNING_SECRET === DEV_QR_SIGNING_SECRET) {
      insecureFields.push("QR_SIGNING_SECRET");
    }

    if (insecureFields.length > 0) {
      throw new Error(
        `Production environment cannot use development defaults for: ${insecureFields.join(", ")}`,
      );
    }
  }

  return {
    ...parsed,
    isProduction: parsed.NODE_ENV === "production",
    isDevelopment: parsed.NODE_ENV === "development",
    isTest: parsed.NODE_ENV === "test",
    effectiveLogLevel:
      parsed.LOG_LEVEL ??
      (parsed.NODE_ENV === "production"
        ? "info"
        : parsed.NODE_ENV === "test"
          ? "silent"
          : "debug"),
  };
}

export const env = parseEnv();
