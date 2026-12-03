import "./docs/extend-zod.js";
import { Scalar } from "@scalar/express-api-reference";
import { toNodeHandler } from "better-auth/node";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { Logger } from "pino";
import { auth } from "./config/auth.js";
import { env } from "./config/env.js";
import { createHttpLogger, logger } from "./config/logger.js";
import { buildOpenApiDocument } from "./docs/openapi.js";
import {
  createErrorHandler,
  notFoundHandler,
} from "./middleware/error-handler.js";
import { cafeAdminRouter } from "./modules/cafe-admin/cafe-admin.routes.js";
import { uploadsRouter } from "./modules/uploads/uploads.routes.js";
import { sendSuccess } from "./utils/response.js";

export interface CreateAppOptions {
  isProduction?: boolean;
  appLogger?: Logger;
}

/**
 * Creates and configures the Express 5 application instance.
 */
export function createApp(options?: CreateAppOptions): Express {
  const app = express();
  const isProduction =
    options?.isProduction ?? env.NODE_ENV === "production";
  const appLogger = options?.appLogger ?? logger;
  let openApiDocumentPromise: ReturnType<typeof buildOpenApiDocument> | null =
    null;

  app.set("trust proxy", 1);

  // Request logging & correlation ID
  app.use(createHttpLogger(appLogger));

  // Security headers (Scalar UI on /docs and /api/auth/reference needs inline scripts/CDN assets)
  const apiHelmet = helmet();
  const docsHelmet = helmet({ contentSecurityPolicy: false });
  app.use((req, res, next) => {
    if (
      req.path === "/docs" ||
      req.path.startsWith("/docs/") ||
      req.path === "/api/auth/reference"
    ) {
      docsHelmet(req, res, next);
      return;
    }
    apiHelmet(req, res, next);
  });

  // Strict CORS allowlist
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true,
    }),
  );

  // Mount Better Auth handler BEFORE express.json() so request streams stay intact.
  app.all("/api/auth/*splat", toNodeHandler(auth));

  // Body & cookie parsing
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // System healthcheck
  app.get("/health", (_req, res) => {
    sendSuccess(res, {
      status: "ok",
      service: "ontime-api",
      environment: env.NODE_ENV,
      timezone: env.TZ,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // OpenAPI JSON & Scalar API Reference UI
  app.get("/openapi.json", async (_req, res, next) => {
    try {
      openApiDocumentPromise ??= buildOpenApiDocument();
      const openApiDocument = await openApiDocumentPromise;
      res.json(openApiDocument);
    } catch (error) {
      next(error);
    }
  });

  app.use(
    "/docs",
    Scalar({
      url: "/openapi.json",
      pageTitle: "ontime.et API Reference",
      theme: "kepler",
    }),
  );

  // Business REST API v1 entrypoint
  const apiV1Router = express.Router();
  apiV1Router.get("/", (_req, res) => {
    sendSuccess(res, {
      name: "ontime.et API",
      version: "v1",
      docsUrl: "/docs",
      openApiUrl: "/openapi.json",
      authDocsUrl: "/api/auth/reference",
    });
  });

  apiV1Router.use("/uploads", uploadsRouter);
  apiV1Router.use("/cafe", cafeAdminRouter);

  app.use("/api/v1", apiV1Router);

  // 404 & centralized error handling (must stay last)
  app.use(notFoundHandler);
  app.use(createErrorHandler({ isProduction }));

  return app;
}

export const app = createApp();
