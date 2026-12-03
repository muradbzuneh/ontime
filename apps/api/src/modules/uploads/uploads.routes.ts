import { Router, type RequestHandler } from "express";
import {
  presignUploadRequestSchema,
  privateUrlQuerySchema,
  type PresignUploadRequest,
  type PrivateUrlQuery,
} from "@workspace/shared";
import { requireAuth } from "../../middleware/auth.js";
import { uploadRateLimiter } from "../../middleware/rate-limit.js";
import { validate } from "../../middleware/validate.js";
import { sendSuccess } from "../../utils/response.js";
import {
  uploadsService as defaultUploadsService,
  type UploadsService,
} from "./uploads.service.js";

export function createUploadsRouter(options?: {
  requireAuthMiddleware?: RequestHandler;
  uploadsService?: UploadsService;
  rateLimiter?: RequestHandler;
}): Router {
  const router = Router();
  const authMiddleware = options?.requireAuthMiddleware ?? requireAuth;
  const service = options?.uploadsService ?? defaultUploadsService;
  const limiter = options?.rateLimiter ?? uploadRateLimiter;

  router.post(
    "/presign",
    authMiddleware,
    limiter,
    validate({ body: presignUploadRequestSchema }),
    async (req, res, next) => {
      try {
        const body = req.validated?.body as PresignUploadRequest;
        const result = await service.presignUpload(req.user!, body);
        sendSuccess(res, result);
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/private-url",
    authMiddleware,
    validate({ query: privateUrlQuerySchema }),
    async (req, res, next) => {
      try {
        const query = req.validated?.query as PrivateUrlQuery;
        const result = await service.getPrivateAssetUrl(req.user!, query.key);
        sendSuccess(res, result);
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}

export const uploadsRouter = createUploadsRouter();
