import { Scalar } from "@scalar/express-api-reference";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { Logger } from "pino";
import { env } from "./config/env.js";
import { createHttpLogger, logger } from "./config/logger.js";
import { buildOpenApiDocument } from "./docs/openapi.js";
import {
  createErrorHandler,
  notFoundHandler,
} from "./middleware/error-handler.js";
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
  const openApiDocument = buildOpenApiDocument();

  app.set("trust proxy", 1);

  // Request logging & correlation ID
  app.use(createHttpLogger(appLogger));

  // Security headers (Scalar UI on /docs needs inline scripts/CDN assets)
  const apiHelmet = helmet();
  const docsHelmet = helmet({ contentSecurityPolicy: false });
  app.use((req, res, next) => {
    if (req.path === "/docs" || req.path.startsWith("/docs/")) {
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

  // NOTE: Better Auth (`/api/auth/*splat`) will be mounted here before express.json().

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
  app.get("/openapi.json", (_req, res) => {
    res.json(openApiDocument);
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
    });
  });

  app.use("/api/v1", apiV1Router);

  // 404 & centralized error handling (must stay last)
  app.use(notFoundHandler);
  app.use(createErrorHandler({ isProduction }));

  return app;
}

export const app = createApp();
