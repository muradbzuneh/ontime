import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import pino, { type Logger, type LoggerOptions } from "pino";
import { pinoHttp, type HttpLogger } from "pino-http";
import { env } from "./env.js";

const REDACTED_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers['set-cookie']",
  "password",
  "token",
  "secret",
];

/**
 * Creates a configured Pino logger instance.
 */
export function createLogger(options?: {
  level?: string;
  isDevelopment?: boolean;
}): Logger {
  const isDev = options?.isDevelopment ?? env.NODE_ENV === "development";
  const defaultLogLevel =
    env.NODE_ENV === "production"
      ? "info"
      : env.NODE_ENV === "test"
        ? "silent"
        : "debug";
  const level = options?.level ?? env.LOG_LEVEL ?? defaultLogLevel;

  const loggerOptions: LoggerOptions = {
    level,
    base: {
      service: "ontime-api",
      env: env.NODE_ENV,
    },
    redact: {
      paths: REDACTED_PATHS,
      censor: "[REDACTED]",
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    ...(isDev
      ? {
          transport: {
            target: "pino-pretty",
            options: {
              colorize: true,
              translateTime: "SYS:yyyy-mm-dd HH:MM:ss",
              ignore: "pid,hostname",
            },
          },
        }
      : {}),
  };

  return pino(loggerOptions);
}

export const logger = createLogger();

/**
 * Creates Pino HTTP request-logging middleware with request ID propagation.
 */
export function createHttpLogger(
  appLogger: Logger = logger,
): HttpLogger<IncomingMessage, ServerResponse> {
  return pinoHttp({
    logger: appLogger,
    genReqId: (req, res) => {
      const existingId = req.headers["x-request-id"];
      const requestId =
        typeof existingId === "string" && existingId.trim().length > 0
          ? existingId.trim()
          : randomUUID();
      res.setHeader("x-request-id", requestId);
      return requestId;
    },
    autoLogging: {
      ignore: (req) => req.url === "/health",
    },
    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) {
        return "error";
      }
      if (res.statusCode >= 400) {
        return "warn";
      }
      return "info";
    },
    customSuccessMessage: (req, res) =>
      `${req.method ?? "UNKNOWN"} ${req.url ?? "/"} -> ${res.statusCode}`,
    customErrorMessage: (req, res, err) =>
      `${req.method ?? "UNKNOWN"} ${req.url ?? "/"} -> ${res.statusCode} (${err.message})`,
  });
}
