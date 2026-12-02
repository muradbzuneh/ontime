import type { ZodError } from "zod";

export const ERROR_CODES = {
  BAD_REQUEST: "BAD_REQUEST",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  ONBOARDING_REQUIRED: "ONBOARDING_REQUIRED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  MIXED_CAFE_CART: "MIXED_CAFE_CART",
  ITEM_UNAVAILABLE: "ITEM_UNAVAILABLE",
  CAFE_CLOSED: "CAFE_CLOSED",
  INVALID_STATUS_TRANSITION: "INVALID_STATUS_TRANSITION",
  ALREADY_REVIEWED: "ALREADY_REVIEWED",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export interface AppErrorOptions {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: ErrorDetail[];
  isOperational?: boolean;
  cause?: unknown;
}

/**
 * Base typed application error carrying HTTP status, domain code, and structured details.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details: ErrorDetail[];
  public readonly isOperational: boolean;

  constructor(options: AppErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = new.target.name;
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details ?? [];
    this.isOperational = options.isOperational ?? true;
    Error.captureStackTrace?.(this, new.target);
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad request.", details: ErrorDetail[] = []) {
    super({
      statusCode: 400,
      code: ERROR_CODES.BAD_REQUEST,
      message,
      details,
    });
  }
}

export class ValidationError extends AppError {
  constructor(
    message = "Request validation failed.",
    details: ErrorDetail[] = [],
  ) {
    super({
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      message,
      details,
    });
  }

  static fromZodError(
    error: ZodError,
    sourceLabel?: "body" | "query" | "params",
  ): ValidationError {
    const details: ErrorDetail[] = error.issues.map((issue) => {
      const path = issue.path.map(String).join(".");
      const field = sourceLabel ? (path ? `${sourceLabel}.${path}` : sourceLabel) : path;
      return {
        ...(field ? { field } : {}),
        message: issue.message,
        code: issue.code,
      };
    });

    return new ValidationError("Request validation failed.", details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    message = "Authentication is required to access this resource.",
    details: ErrorDetail[] = [],
  ) {
    super({
      statusCode: 401,
      code: ERROR_CODES.UNAUTHORIZED,
      message,
      details,
    });
  }
}

export class OnboardingRequiredError extends AppError {
  constructor(
    message = "Please complete customer onboarding before continuing.",
  ) {
    super({
      statusCode: 403,
      code: ERROR_CODES.ONBOARDING_REQUIRED,
      message,
    });
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = "You do not have permission to perform this action.",
    details: ErrorDetail[] = [],
  ) {
    super({
      statusCode: 403,
      code: ERROR_CODES.FORBIDDEN,
      message,
      details,
    });
  }
}

export class NotFoundError extends AppError {
  constructor(
    message = "Requested resource was not found.",
    details: ErrorDetail[] = [],
  ) {
    super({
      statusCode: 404,
      code: ERROR_CODES.NOT_FOUND,
      message,
      details,
    });
  }
}

export type ConflictErrorCode =
  | typeof ERROR_CODES.CONFLICT
  | typeof ERROR_CODES.MIXED_CAFE_CART
  | typeof ERROR_CODES.ITEM_UNAVAILABLE
  | typeof ERROR_CODES.CAFE_CLOSED
  | typeof ERROR_CODES.INVALID_STATUS_TRANSITION
  | typeof ERROR_CODES.ALREADY_REVIEWED;

export class ConflictError extends AppError {
  constructor(
    message = "Resource conflict.",
    code: ConflictErrorCode = ERROR_CODES.CONFLICT,
    details: ErrorDetail[] = [],
  ) {
    super({
      statusCode: 409,
      code,
      message,
      details,
    });
  }
}

export class MixedCafeCartError extends ConflictError {
  constructor(
    message = "All items in an order must belong to the same cafe.",
  ) {
    super(message, ERROR_CODES.MIXED_CAFE_CART);
  }
}

export class ItemUnavailableError extends ConflictError {
  constructor(
    message = "One or more menu items are currently unavailable.",
    details: ErrorDetail[] = [],
  ) {
    super(message, ERROR_CODES.ITEM_UNAVAILABLE, details);
  }
}

export class CafeClosedError extends ConflictError {
  constructor(
    message = "This cafe is currently not accepting orders.",
  ) {
    super(message, ERROR_CODES.CAFE_CLOSED);
  }
}

export class InvalidStatusTransitionError extends ConflictError {
  constructor(
    message = "Resource cannot transition from its current status to the requested status.",
  ) {
    super(message, ERROR_CODES.INVALID_STATUS_TRANSITION);
  }
}

export class AlreadyReviewedError extends ConflictError {
  constructor(
    message = "You have already reviewed this item for the selected order.",
  ) {
    super(message, ERROR_CODES.ALREADY_REVIEWED);
  }
}

export class RateLimitedError extends AppError {
  constructor(
    message = "Too many requests. Please try again later.",
  ) {
    super({
      statusCode: 429,
      code: ERROR_CODES.RATE_LIMITED,
      message,
    });
  }
}

export class InternalServerError extends AppError {
  constructor(
    message = "An unexpected internal error occurred.",
    options?: { isOperational?: boolean; cause?: unknown },
  ) {
    super({
      statusCode: 500,
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message,
      isOperational: options?.isOperational ?? false,
      cause: options?.cause,
    });
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(
    message = "Service is temporarily unavailable.",
    details: ErrorDetail[] = [],
  ) {
    super({
      statusCode: 503,
      code: ERROR_CODES.SERVICE_UNAVAILABLE,
      message,
      details,
    });
  }
}
