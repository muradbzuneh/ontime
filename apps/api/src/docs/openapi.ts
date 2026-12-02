import {
  OpenApiGeneratorV31,
  OpenAPIRegistry,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { env } from "../config/env.js";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "cookieAuth", {
  type: "apiKey",
  in: "cookie",
  name: "better-auth.session_token",
  description: "Better Auth HTTP-only session cookie.",
});

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "Token",
  description: "Bearer token for API / mobile clients.",
});

const ErrorDetailSchema = registry.register(
  "ErrorDetail",
  z.object({
    field: z.string().optional().openapi({ example: "body.email" }),
    message: z.string().openapi({ example: "Invalid email address" }),
    code: z.string().optional().openapi({ example: "invalid_string" }),
  }),
);

export const ErrorResponseSchema = registry.register(
  "ErrorResponse",
  z.object({
    success: z.literal(false),
    error: z.object({
      code: z.string().openapi({ example: "VALIDATION_ERROR" }),
      message: z.string().openapi({ example: "Request validation failed." }),
      details: z.array(ErrorDetailSchema),
    }),
  }),
);

const HealthDataSchema = z.object({
  status: z.enum(["ok"]).openapi({ example: "ok" }),
  service: z.string().openapi({ example: "ontime-api" }),
  environment: z
    .enum(["development", "production", "test"])
    .openapi({ example: "development" }),
  timezone: z.string().openapi({ example: "Africa/Addis_Ababa" }),
  uptimeSeconds: z.number().int().openapi({ example: 42 }),
  timestamp: z.string().datetime().openapi({ example: "2026-12-01T20:00:00.000Z" }),
});

const HealthResponseSchema = registry.register(
  "HealthResponse",
  z.object({
    success: z.literal(true),
    data: HealthDataSchema,
  }),
);

const ApiIndexResponseSchema = registry.register(
  "ApiIndexResponse",
  z.object({
    success: z.literal(true),
    data: z.object({
      name: z.string().openapi({ example: "ontime.et API" }),
      version: z.string().openapi({ example: "v1" }),
      docsUrl: z.string().openapi({ example: "/docs" }),
      openApiUrl: z.string().openapi({ example: "/openapi.json" }),
    }),
  }),
);

registry.registerPath({
  method: "get",
  path: "/health",
  tags: ["System"],
  summary: "Healthcheck",
  description: "Returns API process health, runtime environment, and timezone status.",
  responses: {
    200: {
      description: "Service is healthy.",
      content: {
        "application/json": {
          schema: HealthResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1",
  tags: ["System"],
  summary: "API v1 metadata",
  description: "Returns API version metadata and documentation endpoints.",
  responses: {
    200: {
      description: "API metadata.",
      content: {
        "application/json": {
          schema: ApiIndexResponseSchema,
        },
      },
    },
  },
});

/**
 * Generates the OpenAPI 3.1.0 specification document for `ontime.et` API.
 */
export function buildOpenApiDocument() {
  const generator = new OpenApiGeneratorV31(registry.definitions);

  return generator.generateDocument({
    openapi: "3.1.0",
    info: {
      title: "ontime.et API",
      version: "1.0.0",
      description:
        "Backend REST API for ontime.et (university cafe food pre-ordering, live queue ETA, manual mobile banking verification, and QR pickup). Auth routes live under `/api/auth/*`, business routes under `/api/v1/*`.",
    },
    servers: [
      {
        url: env.API_PUBLIC_URL,
        description: "Configured API server",
      },
    ],
    tags: [
      { name: "System", description: "Healthcheck and service metadata" },
      { name: "Public", description: "Unauthenticated catalog and cafe discovery" },
      { name: "Customers", description: "Customer onboarding and profile" },
      { name: "Orders", description: "Order checkout, payment proof, and reviews" },
      { name: "Cafe Admin", description: "Cafe operations, menu, queue, and settlements" },
      { name: "Notifications", description: "User notifications and push subscriptions" },
      { name: "Uploads", description: "S3/MinIO presigned upload and private read URLs" },
      { name: "Super Admin", description: "Platform provisioning and settlement verification" },
    ],
  });
}
