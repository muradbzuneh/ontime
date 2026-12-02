import express from "express";
import { defineEnv } from "nviron";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  assertProductionDbEnv,
  dbEnvSchema,
} from "@workspace/db";
import { createApp } from "../app.js";
import { createDbClient, db } from "../config/db.js";
import { assertProductionSecrets, envSchema } from "../config/env.js";
import { createLogger } from "../config/logger.js";
import {
  AlreadyReviewedError,
  CafeClosedError,
  ForbiddenError,
  InternalServerError,
  InvalidStatusTransitionError,
  ItemUnavailableError,
  MixedCafeCartError,
  NotFoundError,
  OnboardingRequiredError,
  RateLimitedError,
  UnauthorizedError,
} from "../errors/app-error.js";
import {
  createErrorHandler,
  notFoundHandler,
} from "../middleware/error-handler.js";
import { validate } from "../middleware/validate.js";
import {
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from "../utils/response.js";

const silentLogger = createLogger({ level: "silent", isDevelopment: false });

function createErrorTestApp(isProduction: boolean) {
  const testApp = express();
  testApp.use(express.json());

  testApp.get("/unauthorized", () => {
    throw new UnauthorizedError("Session cookie expired.");
  });

  testApp.get("/forbidden", () => {
    throw new ForbiddenError("Cafe tenant mismatch.");
  });

  testApp.get("/unexpected", () => {
    throw new Error("Sensitive database connection string leaked");
  });

  testApp.post(
    "/validated/:id",
    validate({
      params: z.object({ id: z.string().uuid() }),
      query: z.object({ includeInactive: z.enum(["true", "false"]).optional() }),
      body: z.object({ quantity: z.number().int().positive() }),
    }),
    (req, res) => {
      sendCreated(res, {
        params: req.validated?.params,
        query: req.validated?.query,
        body: req.body,
      });
    },
  );

  testApp.get("/paginated", (_req, res) => {
    sendPaginated(res, [{ id: 1 }, { id: 2 }], {
      page: 2,
      limit: 10,
      total: 25,
    });
  });

  testApp.delete("/empty", (_req, res) => {
    sendNoContent(res);
  });

  testApp.get("/ok", (_req, res) => {
    sendSuccess(res, { hello: "world" });
  });

  testApp.use(notFoundHandler);
  testApp.use(createErrorHandler({ isProduction }));

  return testApp;
}

describe("Environment configuration (nviron)", () => {
  it("parses defaults and transforms typed fields", () => {
    const parsed = defineEnv(envSchema, {
      source: {
        NODE_ENV: "development",
        PORT: "4000",
        CORS_ORIGINS: "http://localhost:3000, https://ontime.et",
        S3_FORCE_PATH_STYLE: "false",
      },
    });

    expect(parsed.PORT).toBe(4000);
    expect(parsed.TZ).toBe("Africa/Addis_Ababa");
    expect(parsed.CORS_ORIGINS).toEqual([
      "http://localhost:3000",
      "https://ontime.et",
    ]);
    expect(parsed.S3_FORCE_PATH_STYLE).toBe(false);
    expect(parsed.PLATFORM_SETTLEMENT_ACCOUNTS_JSON).toHaveLength(1);
  });

  it("rejects production startup with development secret defaults", () => {
    const prodWithDefaults = defineEnv(envSchema, {
      source: {
        NODE_ENV: "production",
      },
    });

    expect(() => assertProductionSecrets(prodWithDefaults)).toThrow(
      /Production environment cannot use development defaults/,
    );
  });

  it("rejects non-PostgreSQL DATABASE_URL values", () => {
    expect(() =>
      defineEnv(envSchema, {
        source: {
          NODE_ENV: "development",
          DATABASE_URL: "mysql://localhost:3306/ontime",
        },
      }),
    ).toThrow(/Nviron/);
  });

  it("rejects invalid PORT values", () => {
    expect(() =>
      defineEnv(envSchema, {
        source: {
          NODE_ENV: "development",
          PORT: "not-a-number",
        },
      }),
    ).toThrow(/Nviron/);
  });
});

describe("Database package (@workspace/db) integration", () => {
  it("validates database env defaults and blocks dev default in production", () => {
    const parsed = defineEnv(dbEnvSchema, {
      source: {
        NODE_ENV: "development",
        DB_POOL_MAX: "20",
      },
    });

    expect(parsed.DB_POOL_MAX).toBe(20);
    expect(parsed.DATABASE_URL).toMatch(/^postgresql:\/\//);

    const prodWithDefault = defineEnv(dbEnvSchema, {
      source: {
        NODE_ENV: "production",
      },
    });

    expect(() => assertProductionDbEnv(prodWithDefault)).toThrow(
      /Production environment cannot use development default for: DATABASE_URL/,
    );
  });

  it("initializes Drizzle ORM client cleanly", async () => {
    expect(db).toBeDefined();
    const { db: isolatedDb, queryClient } = createDbClient(
      "postgresql://ontime:ontime_dev_password@localhost:5432/ontime",
      { max: 2 },
    );
    expect(isolatedDb).toBeDefined();
    await queryClient.end({ timeout: 1 });
  });
});

describe("Custom error classes", () => {
  it("sets expected HTTP statuses and error codes", () => {
    expect(new UnauthorizedError()).toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
      isOperational: true,
    });
    expect(new OnboardingRequiredError()).toMatchObject({
      statusCode: 403,
      code: "ONBOARDING_REQUIRED",
    });
    expect(new ForbiddenError()).toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN",
    });
    expect(new NotFoundError()).toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });
    expect(new MixedCafeCartError()).toMatchObject({
      statusCode: 409,
      code: "MIXED_CAFE_CART",
    });
    expect(new ItemUnavailableError()).toMatchObject({
      statusCode: 409,
      code: "ITEM_UNAVAILABLE",
    });
    expect(new CafeClosedError()).toMatchObject({
      statusCode: 409,
      code: "CAFE_CLOSED",
    });
    expect(new InvalidStatusTransitionError()).toMatchObject({
      statusCode: 409,
      code: "INVALID_STATUS_TRANSITION",
    });
    expect(new AlreadyReviewedError()).toMatchObject({
      statusCode: 409,
      code: "ALREADY_REVIEWED",
    });
    expect(new RateLimitedError()).toMatchObject({
      statusCode: 429,
      code: "RATE_LIMITED",
    });
    expect(new InternalServerError()).toMatchObject({
      statusCode: 500,
      code: "INTERNAL_SERVER_ERROR",
      isOperational: false,
    });
  });
});

describe("Global error handler (development vs production) & response utils", () => {
  const devApp = createErrorTestApp(false);
  const prodApp = createErrorTestApp(true);

  it("returns stack trace and raw 500 error message in development", async () => {
    const res = await request(devApp).get("/unexpected");
    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("INTERNAL_SERVER_ERROR");
    expect(res.body.error.message).toBe(
      "Sensitive database connection string leaked",
    );
    expect(typeof res.body.error.stack).toBe("string");
  });

  it("hides stack trace and masks unexpected 500 error message in production", async () => {
    const res = await request(prodApp).get("/unexpected");
    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("INTERNAL_SERVER_ERROR");
    expect(res.body.error.message).toBe("An unexpected internal error occurred.");
    expect(res.body.error.stack).toBeUndefined();
    expect(res.body.error.details).toEqual([]);
  });

  it("keeps operational 401 message in production while omitting stack trace", async () => {
    const devRes = await request(devApp).get("/unauthorized");
    expect(devRes.status).toBe(401);
    expect(devRes.body.error.code).toBe("UNAUTHORIZED");
    expect(devRes.body.error.message).toBe("Session cookie expired.");
    expect(typeof devRes.body.error.stack).toBe("string");

    const prodRes = await request(prodApp).get("/unauthorized");
    expect(prodRes.status).toBe(401);
    expect(prodRes.body.error.code).toBe("UNAUTHORIZED");
    expect(prodRes.body.error.message).toBe("Session cookie expired.");
    expect(prodRes.body.error.stack).toBeUndefined();
  });

  it("validates params, query, and body with Zod and returns VALIDATION_ERROR on failure", async () => {
    const badRes = await request(prodApp)
      .post("/validated/not-a-uuid")
      .send({ quantity: -1 });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);
    expect(badRes.body.error.code).toBe("VALIDATION_ERROR");
    expect(badRes.body.error.details.length).toBeGreaterThan(0);

    const validId = "550e8400-e29b-41d4-a716-446655440000";
    const okRes = await request(prodApp)
      .post(`/validated/${validId}?includeInactive=true`)
      .send({ quantity: 3 });
    expect(okRes.status).toBe(201);
    expect(okRes.body).toEqual({
      success: true,
      data: {
        params: { id: validId },
        query: { includeInactive: "true" },
        body: { quantity: 3 },
      },
    });
  });

  it("formats paginated and empty responses consistently", async () => {
    const paginatedRes = await request(prodApp).get("/paginated");
    expect(paginatedRes.status).toBe(200);
    expect(paginatedRes.body).toEqual({
      success: true,
      data: [{ id: 1 }, { id: 2 }],
      meta: {
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
      },
    });

    const emptyRes = await request(prodApp).delete("/empty");
    expect(emptyRes.status).toBe(204);
  });
});

describe("Express app & OpenAPI / Scalar UI", () => {
  const testApp = createApp({ isProduction: false, appLogger: silentLogger });

  it("serves GET /health with structured envelope and x-request-id", async () => {
    const res = await request(testApp).get("/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(res.body.data.service).toBe("ontime-api");
    expect(res.body.data.timezone).toBe("Africa/Addis_Ababa");
  });

  it("serves GET /api/v1 metadata", async () => {
    const res = await request(testApp).get("/api/v1");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        name: "ontime.et API",
        version: "v1",
        docsUrl: "/docs",
        openApiUrl: "/openapi.json",
      },
    });
  });

  it("serves OpenAPI 3.1.0 JSON at /openapi.json", async () => {
    const res = await request(testApp).get("/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.1.0");
    expect(res.body.info.title).toBe("ontime.et API");
    expect(res.body.paths["/health"]).toBeDefined();
    expect(res.body.paths["/api/v1"]).toBeDefined();
  });

  it("serves Scalar API Reference HTML at /docs without strict CSP blocking", async () => {
    const res = await request(testApp).get("/docs");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.headers["content-security-policy"]).toBeUndefined();
    expect(res.text).toContain("/openapi.json");
  });

  it("returns structured 404 NOT_FOUND for unknown routes", async () => {
    const res = await request(testApp).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
