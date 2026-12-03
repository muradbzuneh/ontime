import { Router, type RequestHandler } from "express";
import {
  bankAccountIdParamSchema,
  cafeMenuQuerySchema,
  cafeOrdersQuerySchema,
  cafeSettlementsQuerySchema,
  createBankAccountSchema,
  createMenuItemSchema,
  menuItemIdParamSchema,
  orderIdParamSchema,
  settlementIdParamSchema,
  submitSettlementProofSchema,
  updateBankAccountSchema,
  updateCafeProfileSchema,
  updateCafeOrderStatusSchema,
  updateMenuItemSchema,
  verifyPaymentSchema,
  verifyQrSchema,
  type CafeMenuQuery,
  type CafeOrdersQuery,
  type CafeSettlementsQuery,
  type CreateBankAccountInput,
  type CreateMenuItemInput,
  type SubmitSettlementProofInput,
  type UpdateBankAccountInput,
  type UpdateCafeOrderStatusInput,
  type UpdateCafeProfileInput,
  type UpdateMenuItemInput,
  type VerifyPaymentInput,
  type VerifyQrInput,
} from "@workspace/shared";
import {
  requireAuth,
  requireCafeAccess,
  requireRole,
} from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from "../../utils/response.js";
import {
  cafeAdminService as defaultCafeAdminService,
  type CafeAdminService,
} from "./cafe-admin.service.js";

export function createCafeAdminRouter(options?: {
  requireAuthMiddleware?: RequestHandler;
  cafeAdminService?: CafeAdminService;
}): Router {
  const router = Router();
  const authMiddleware = options?.requireAuthMiddleware ?? requireAuth;
  const service = options?.cafeAdminService ?? defaultCafeAdminService;

  router.use(authMiddleware, requireRole("CAFE_ADMIN"), requireCafeAccess);

  // --- Profile & Bank Accounts ---

  router.get("/profile", async (req, res, next) => {
    try {
      const profile = await service.getProfile(req.user!.cafeId!);
      sendSuccess(res, profile);
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    "/profile",
    validate({ body: updateCafeProfileSchema }),
    async (req, res, next) => {
      try {
        const body = req.validated?.body as UpdateCafeProfileInput;
        const updated = await service.updateProfile(req.user!.cafeId!, body);
        sendSuccess(res, updated);
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/bank-accounts",
    validate({ body: createBankAccountSchema }),
    async (req, res, next) => {
      try {
        const body = req.validated?.body as CreateBankAccountInput;
        const created = await service.createBankAccount(
          req.user!.cafeId!,
          body,
        );
        sendCreated(res, created);
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/bank-accounts/:id",
    validate({
      params: bankAccountIdParamSchema,
      body: updateBankAccountSchema,
    }),
    async (req, res, next) => {
      try {
        const { id } = req.validated?.params as { id: string };
        const body = req.validated?.body as UpdateBankAccountInput;
        const updated = await service.updateBankAccount(
          req.user!.cafeId!,
          id,
          body,
        );
        sendSuccess(res, updated);
      } catch (error) {
        next(error);
      }
    },
  );

  router.delete(
    "/bank-accounts/:id",
    validate({ params: bankAccountIdParamSchema }),
    async (req, res, next) => {
      try {
        const { id } = req.validated?.params as { id: string };
        await service.deleteBankAccount(req.user!.cafeId!, id);
        sendNoContent(res);
      } catch (error) {
        next(error);
      }
    },
  );

  // --- Menu Management ---

  router.get(
    "/menu",
    validate({ query: cafeMenuQuerySchema }),
    async (req, res, next) => {
      try {
        const query = req.validated?.query as CafeMenuQuery;
        const items = await service.listMenu(req.user!.cafeId!, query);
        sendSuccess(res, items);
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/menu",
    validate({ body: createMenuItemSchema }),
    async (req, res, next) => {
      try {
        const body = req.validated?.body as CreateMenuItemInput;
        const created = await service.createMenuItem(req.user!.cafeId!, body);
        sendCreated(res, created);
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/menu/:id",
    validate({ params: menuItemIdParamSchema, body: updateMenuItemSchema }),
    async (req, res, next) => {
      try {
        const { id } = req.validated?.params as { id: string };
        const body = req.validated?.body as UpdateMenuItemInput;
        const updated = await service.updateMenuItem(
          req.user!.cafeId!,
          id,
          body,
        );
        sendSuccess(res, updated);
      } catch (error) {
        next(error);
      }
    },
  );

  // --- Orders, Payment Verification & QR Pickup ---

  router.get(
    "/orders",
    validate({ query: cafeOrdersQuerySchema }),
    async (req, res, next) => {
      try {
        const query = req.validated?.query as CafeOrdersQuery;
        const { items, total } = await service.listOrders(
          req.user!.cafeId!,
          query,
        );
        sendPaginated(res, items, {
          page: query.page,
          limit: query.limit,
          total,
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/orders/:id/verify-payment",
    validate({ params: orderIdParamSchema, body: verifyPaymentSchema }),
    async (req, res, next) => {
      try {
        const { id } = req.validated?.params as { id: string };
        const body = req.validated?.body as VerifyPaymentInput;
        const updated = await service.verifyOrderPayment(
          req.user!.cafeId!,
          req.user!.id,
          id,
          body,
        );
        sendSuccess(res, updated);
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/orders/:id/status",
    validate({
      params: orderIdParamSchema,
      body: updateCafeOrderStatusSchema,
    }),
    async (req, res, next) => {
      try {
        const { id } = req.validated?.params as { id: string };
        const body = req.validated?.body as UpdateCafeOrderStatusInput;
        const updated = await service.updateOrderStatus(
          req.user!.cafeId!,
          req.user!.id,
          id,
          body,
        );
        sendSuccess(res, updated);
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/orders/verify-qr",
    validate({ body: verifyQrSchema }),
    async (req, res, next) => {
      try {
        const body = req.validated?.body as VerifyQrInput;
        const result = await service.verifyQrPickup(
          req.user!.cafeId!,
          req.user!.id,
          body,
        );
        sendSuccess(res, result);
      } catch (error) {
        next(error);
      }
    },
  );

  // --- Nightly Commission Settlements ---

  router.get(
    "/settlements",
    validate({ query: cafeSettlementsQuerySchema }),
    async (req, res, next) => {
      try {
        const query = req.validated?.query as CafeSettlementsQuery;
        const { data, total } = await service.listSettlements(
          req.user!.cafeId!,
          query,
        );
        const totalPages = Math.max(1, Math.ceil(total / query.limit));
        sendSuccess(res, data, {
          meta: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/settlements/:id/proof",
    validate({
      params: settlementIdParamSchema,
      body: submitSettlementProofSchema,
    }),
    async (req, res, next) => {
      try {
        const { id } = req.validated?.params as { id: string };
        const body = req.validated?.body as SubmitSettlementProofInput;
        const updated = await service.submitSettlementProof(
          req.user!.cafeId!,
          id,
          body,
        );
        sendSuccess(res, updated);
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}

export const cafeAdminRouter = createCafeAdminRouter();
