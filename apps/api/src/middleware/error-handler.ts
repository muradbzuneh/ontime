import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import {
  AppError,
  BadRequestError,
  ERROR_CODES,
  NotFoundError,
  ValidationError,
  type ErrorCode,
  type ErrorDetail,
} from "../errors/app-error.js";
import { sendError } from "../utils/response.js";

interface NormalizedError {
  statusCode: number;
  code: ErrorCode | string;
  message: string;
  details: ErrorDetail[];
  isOperational: boolean;
  stack?: string;
}

function isMalformedJsonError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    (err as { status?: unknown }).status === 400 &&
    "body" in err
  );
}

function normalizeError(err: unknown): NormalizedError {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
      isOperational: err.isOperational,
      stack: err.stack,
    };
  }

  if (err instanceof ZodError) {
    const validationErr = ValidationError.fromZodError(err);
    return {
      statusCode: validationErr.statusCode,
      code: validationErr.code,
      message: validationErr.message,
      details: validationErr.details,
      isOperational: true,
      stack: err.stack,
    };
  }

  if (isMalformedJsonError(err)) {
    const badReq = new BadRequestError("Malformed JSON request body.");
    return {
      statusCode: badReq.statusCode,
      code: badReq.code,
      message: badReq.message,
      details: badReq.details,
      isOperational: true,
      stack: err instanceof Error ? err.stack : undefined,
    };
  }

  if (err instanceof Error) {
    return {
      statusCode: 500,
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: err.message || "An unexpected internal error occurred.",
      details: [],
      isOperational: false,
      stack: err.stack,
    };
  }

  return {
    statusCode: 500,
    code: ERROR_CODES.INTERNAL_SERVER_ERROR,
    message: "An unexpected internal error occurred.",
    details: [],
    isOperational: false,
  };
}

/**
 * Forwards unmatched routes as a typed `NotFoundError` to the global error handler.
 */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found.`));
};

/**
 * Builds the global Express error handler with explicit production/development behavior.
 */
export function createErrorHandler(options?: {
  isProduction?: boolean;
}): ErrorRequestHandler {
  const isProduction =
    options?.isProduction ?? env.NODE_ENV === "production";

  return (err, req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }

    const normalized = normalizeError(err);
    const reqLogger = req.log ?? logger;
    const requestId = req.id;

    if (normalized.statusCode >= 500 || !normalized.isOperational) {
      reqLogger.error(
        {
          err,
          requestId,
          statusCode: normalized.statusCode,
          code: normalized.code,
          method: req.method,
          path: req.originalUrl,
        },
        normalized.message,
      );
    } else {
      reqLogger.warn(
        {
          requestId,
          statusCode: normalized.statusCode,
          code: normalized.code,
          details: normalized.details,
          method: req.method,
          path: req.originalUrl,
        },
        normalized.message,
      );
    }

    // In production, hide stack traces and mask unexpected 5xx internal error details.
    const shouldMaskMessage =
      isProduction &&
      normalized.statusCode >= 500 &&
      !normalized.isOperational;

    const responseMessage = shouldMaskMessage
      ? "An unexpected internal error occurred."
      : normalized.message;

    const responseDetails = shouldMaskMessage ? [] : normalized.details;

    sendError(res, {
      statusCode: normalized.statusCode,
      code: normalized.code,
      message: responseMessage,
      details: responseDetails,
      ...(isProduction ? {} : { stack: normalized.stack }),
    });
  };
}

export const errorHandler: ErrorRequestHandler = createErrorHandler();
