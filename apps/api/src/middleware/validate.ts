import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ValidationError } from "../errors/app-error.js";

export interface ValidationSchemas<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown,
> {
  body?: ZodType<TBody>;
  query?: ZodType<TQuery>;
  params?: ZodType<TParams>;
}

export interface ValidatedRequestData<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown,
> {
  body?: TBody;
  query?: TQuery;
  params?: TParams;
}

declare global {
  namespace Express {
    interface Request {
      validated?: ValidatedRequestData;
    }
  }
}

/**
 * Validates `req.body`, `req.query`, and `req.params` against Zod schemas.
 * Parsed results are attached to `req.validated` (and `req.body` for body schemas).
 */
export function validate<TBody = unknown, TQuery = unknown, TParams = unknown>(
  schemas: ValidationSchemas<TBody, TQuery, TParams>,
): RequestHandler {
  return async (req, _res, next) => {
    const validated: ValidatedRequestData<TBody, TQuery, TParams> = {};

    if (schemas.params) {
      const result = await schemas.params.safeParseAsync(req.params);
      if (!result.success) {
        next(ValidationError.fromZodError(result.error, "params"));
        return;
      }
      validated.params = result.data;
    }

    if (schemas.query) {
      const result = await schemas.query.safeParseAsync(req.query);
      if (!result.success) {
        next(ValidationError.fromZodError(result.error, "query"));
        return;
      }
      validated.query = result.data;
    }

    if (schemas.body) {
      const result = await schemas.body.safeParseAsync(req.body);
      if (!result.success) {
        next(ValidationError.fromZodError(result.error, "body"));
        return;
      }
      validated.body = result.data;
      req.body = result.data;
    }

    req.validated = validated;
    next();
  };
}
