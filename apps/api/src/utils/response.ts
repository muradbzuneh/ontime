import type { Response } from "express";
import type { ErrorCode, ErrorDetail } from "../errors/app-error.js";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SuccessResponseEnvelope<
  T,
  M extends object = Record<string, unknown>,
> {
  success: true;
  data: T;
  meta?: M;
}

export interface ErrorResponseEnvelope {
  success: false;
  error: {
    code: ErrorCode | string;
    message: string;
    details: ErrorDetail[];
    stack?: string;
  };
}

/**
 * Sends a structured JSON success response matching the API response envelope.
 */
export function sendSuccess<T, M extends object = Record<string, unknown>>(
  res: Response,
  data: T,
  options?: {
    statusCode?: number;
    meta?: M;
  },
): Response<SuccessResponseEnvelope<T, M>> {
  const statusCode = options?.statusCode ?? 200;
  const payload: SuccessResponseEnvelope<T, M> =
    options?.meta !== undefined
      ? { success: true, data, meta: options.meta }
      : { success: true, data };

  return res.status(statusCode).json(payload);
}

/**
 * Sends a `201 Created` structured JSON response.
 */
export function sendCreated<T, M extends object = Record<string, unknown>>(
  res: Response,
  data: T,
  meta?: M,
): Response<SuccessResponseEnvelope<T, M>> {
  return sendSuccess(res, data, { statusCode: 201, meta });
}

/**
 * Sends a `200 OK` paginated structured JSON response with computed `totalPages`.
 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  pagination: { page: number; limit: number; total: number },
): Response<SuccessResponseEnvelope<T[], PaginationMeta>> {
  const totalPages =
    pagination.limit > 0
      ? Math.max(1, Math.ceil(pagination.total / pagination.limit))
      : 1;

  return sendSuccess(res, data, {
    statusCode: 200,
    meta: {
      page: pagination.page,
      limit: pagination.limit,
      total: pagination.total,
      totalPages,
    },
  });
}

/**
 * Sends a `204 No Content` response.
 */
export function sendNoContent(res: Response): Response {
  return res.status(204).send();
}

/**
 * Sends a structured JSON error response matching the API error envelope.
 */
export function sendError(
  res: Response,
  params: {
    statusCode: number;
    code: ErrorCode | string;
    message: string;
    details?: ErrorDetail[];
    stack?: string;
  },
): Response<ErrorResponseEnvelope> {
  const payload: ErrorResponseEnvelope = {
    success: false,
    error: {
      code: params.code,
      message: params.message,
      details: params.details ?? [],
      ...(params.stack ? { stack: params.stack } : {}),
    },
  };

  return res.status(params.statusCode).json(payload);
}
