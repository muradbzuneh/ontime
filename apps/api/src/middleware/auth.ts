import type { UserRole } from "@workspace/db";
import { fromNodeHeaders } from "better-auth/node";
import type { RequestHandler } from "express";
import { auth, type AuthSession, type AuthUser } from "../config/auth.js";
import {
  ForbiddenError,
  OnboardingRequiredError,
  UnauthorizedError,
} from "../errors/app-error.js";

export type SessionResolver = (
  headers: Headers,
) => Promise<AuthSession | null>;

declare global {
  namespace Express {
    interface Request {
      authSession?: AuthSession;
      user?: AuthUser;
    }
  }
}

const defaultSessionResolver: SessionResolver = (headers) =>
  auth.api.getSession({ headers });

/**
 * Verifies the Better Auth session (cookie or bearer token) and attaches `req.user` & `req.authSession`.
 */
export function createRequireAuth(
  resolveSession: SessionResolver = defaultSessionResolver,
): RequestHandler {
  return async (req, _res, next) => {
    try {
      const session = await resolveSession(fromNodeHeaders(req.headers));
      if (!session?.user) {
        next(new UnauthorizedError());
        return;
      }

      if (session.user.isActive === false) {
        next(new ForbiddenError("Your account has been deactivated."));
        return;
      }

      req.authSession = session;
      req.user = session.user;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const requireAuth: RequestHandler = createRequireAuth();

/**
 * Restricts route access to users with one of the allowed platform roles.
 */
export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      next(new ForbiddenError());
      return;
    }

    next();
  };
}

/**
 * Ensures the authenticated user is a customer who completed onboarding.
 */
export const requireOnboardedCustomer: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }

  if (req.user.role !== "CUSTOMER") {
    next(new ForbiddenError("Customer role is required."));
    return;
  }

  if (!req.user.onboardingCompleted) {
    next(new OnboardingRequiredError());
    return;
  }

  next();
};

/**
 * Ensures the authenticated user is a cafe admin bound to a specific `cafeId`.
 */
export const requireCafeAccess: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }

  if (
    req.user.role !== "CAFE_ADMIN" ||
    typeof req.user.cafeId !== "string" ||
    req.user.cafeId.length === 0
  ) {
    next(new ForbiddenError("Cafe admin access with assigned cafe is required."));
    return;
  }

  next();
};
