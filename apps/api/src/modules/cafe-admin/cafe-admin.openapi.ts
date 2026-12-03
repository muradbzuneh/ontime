import "../../docs/extend-zod.js";
import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  bankAccountIdParamSchema,
  cafeMenuQuerySchema,
  cafeOrdersQuerySchema,
  cafeSettlementsQuerySchema,
  commissionModeSchema,
  createBankAccountSchema,
  createMenuItemSchema,
  menuItemIdParamSchema,
  orderIdParamSchema,
  orderStatusSchema,
  pickupModeSchema,
  settlementIdParamSchema,
  settlementStatusSchema,
  submitSettlementProofSchema,
  updateBankAccountSchema,
  updateCafeOrderStatusSchema,
  updateCafeProfileSchema,
  updateMenuItemSchema,
  verifyPaymentSchema,
  verifyQrSchema,
} from "@workspace/shared";

export function registerCafeAdminOpenApi(
  registry: OpenAPIRegistry,
  errorResponseRef: z.ZodTypeAny,
): void {
  const authSecurity: Array<Record<string, string[]>> = [
    { cookieAuth: [] },
    { bearerAuth: [] },
  ];

  const UpdateCafeProfileRequestRef = registry.register(
    "UpdateCafeProfileRequest",
    updateCafeProfileSchema,
  );
  const CreateBankAccountRequestRef = registry.register(
    "CreateBankAccountRequest",
    createBankAccountSchema,
  );
  const UpdateBankAccountRequestRef = registry.register(
    "UpdateBankAccountRequest",
    updateBankAccountSchema,
  );
  const CreateMenuItemRequestRef = registry.register(
    "CreateMenuItemRequest",
    createMenuItemSchema,
  );
  const UpdateMenuItemRequestRef = registry.register(
    "UpdateMenuItemRequest",
    updateMenuItemSchema,
  );
  const VerifyPaymentRequestRef = registry.register(
    "VerifyPaymentRequest",
    verifyPaymentSchema,
  );
  const UpdateCafeOrderStatusRequestRef = registry.register(
    "UpdateCafeOrderStatusRequest",
    updateCafeOrderStatusSchema,
  );
  const VerifyQrRequestRef = registry.register(
    "VerifyQrRequest",
    verifyQrSchema,
  );
  const SubmitSettlementProofRequestRef = registry.register(
    "SubmitSettlementProofRequest",
    submitSettlementProofSchema,
  );

  const PaginationMetaSchema = registry.register(
    "PaginationMeta",
    z.object({
      page: z.number().int().min(1),
      limit: z.number().int().min(1),
      total: z.number().int().min(0),
      totalPages: z.number().int().min(1),
    }),
  );

  const BankAccountSchema = registry.register(
    "CafeBankAccount",
    z.object({
      id: z.string().uuid(),
      cafeId: z.string().uuid(),
      providerName: z.string(),
      accountHolderName: z.string(),
      accountNumberOrPhone: z.string(),
      instructions: z.string().nullable(),
      isActive: z.boolean(),
      displayOrder: z.number().int(),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
    }),
  );

  const CafeProfileSchema = registry.register(
    "CafeProfile",
    z.object({
      id: z.string().uuid(),
      campusId: z.string().uuid(),
      campus: z.object({
        id: z.string().uuid(),
        name: z.string(),
        shortCode: z.string(),
        city: z.string(),
      }),
      name: z.string(),
      slug: z.string(),
      description: z.string().nullable(),
      locationOnCampus: z.string().nullable(),
      phoneNumber: z.string().nullable(),
      logoKey: z.string().nullable(),
      logoUrl: z.string().url().nullable(),
      coverImageKey: z.string().nullable(),
      coverImageUrl: z.string().url().nullable(),
      openingTime: z.string(),
      closingTime: z.string(),
      isAcceptingOrders: z.boolean(),
      setupCompleted: z.boolean(),
      maxConcurrentOrders: z.number().int(),
      almostReadyLeadMinutes: z.number().int(),
      commissionMode: commissionModeSchema,
      bankAccounts: z.array(BankAccountSchema),
      setupChecklist: z.object({
        hasProfileDetails: z.boolean(),
        hasActiveBankAccount: z.boolean(),
        hasMenuItem: z.boolean(),
      }),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
    }),
  );

  const CafeMenuItemSchema = registry.register(
    "CafeMenuItem",
    z.object({
      id: z.string().uuid(),
      cafeId: z.string().uuid(),
      categoryId: z.string().uuid(),
      category: z.object({
        id: z.string().uuid(),
        name: z.string(),
        slug: z.string(),
      }),
      name: z.string(),
      description: z.string().nullable(),
      imageKey: z.string().nullable(),
      imageUrl: z.string().url().nullable(),
      priceSantim: z.number().int(),
      priceEtb: z.string(),
      estimatedPrepMinutes: z.number().int(),
      isAvailable: z.boolean(),
      isArchived: z.boolean(),
      averageRating: z.number(),
      reviewCount: z.number().int(),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
    }),
  );

  const CafeOrderSchema = registry.register(
    "CafeOrder",
    z.object({
      id: z.string().uuid(),
      orderNumber: z.string(),
      cafeId: z.string().uuid(),
      status: orderStatusSchema,
      pickupMode: pickupModeSchema,
      scheduledFor: z.string().datetime().nullable(),
      cookStartAt: z.string().datetime().nullable(),
      subtotalSantim: z.number().int(),
      customerFeeSantim: z.number().int(),
      cafeFeeSantim: z.number().int(),
      platformCommissionSantim: z.number().int(),
      totalSantim: z.number().int(),
      totalEtb: z.string(),
      basePrepMinutes: z.number().int(),
      estimatedReadyAt: z.string().datetime().nullable(),
      pickupCode: z.string(),
      customerNotes: z.string().nullable(),
      rejectionReason: z.string().nullable(),
      cancelReason: z.string().nullable(),
      isCommissionBillable: z.boolean(),
      paymentExpiresAt: z.string().datetime(),
      confirmedAt: z.string().datetime().nullable(),
      preparingAt: z.string().datetime().nullable(),
      almostReadyAt: z.string().datetime().nullable(),
      readyAt: z.string().datetime().nullable(),
      completedAt: z.string().datetime().nullable(),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
      customer: z.object({
        id: z.string(),
        name: z.string(),
        email: z.string().email(),
        phoneNumber: z.string().nullable(),
      }),
      items: z.array(
        z.object({
          id: z.string().uuid(),
          orderId: z.string().uuid(),
          menuItemId: z.string().uuid(),
          itemNameSnapshot: z.string(),
          unitPriceSantimSnapshot: z.number().int(),
          prepMinutesSnapshot: z.number().int(),
          quantity: z.number().int(),
          lineTotalSantim: z.number().int(),
        }),
      ),
      paymentProofs: z.array(
        z.object({
          id: z.string().uuid(),
          cafeBankAccountId: z.string().uuid().nullable(),
          screenshotKey: z.string(),
          screenshotUrl: z.string().url(),
          transactionReference: z.string().nullable(),
          submittedAt: z.string().datetime(),
          reviewDecision: z.string(),
          reviewedAt: z.string().datetime().nullable(),
          reviewNotes: z.string().nullable(),
        }),
      ),
    }),
  );

  const CafeSettlementItemSchema = registry.register(
    "CafeSettlementItem",
    z.object({
      id: z.string().uuid(),
      cafeId: z.string().uuid(),
      settlementDate: z.string(),
      billableOrderCount: z.number().int(),
      totalCommissionSantim: z.number().int(),
      totalCommissionEtb: z.string(),
      customerCollectedFeeSantim: z.number().int(),
      cafeAbsorbedFeeSantim: z.number().int(),
      status: settlementStatusSchema,
      proofScreenshotKey: z.string().nullable(),
      proofScreenshotUrl: z.string().url().nullable(),
      transactionReference: z.string().nullable(),
      submittedAt: z.string().datetime().nullable(),
      verifiedAt: z.string().datetime().nullable(),
      notes: z.string().nullable(),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
      orders: z.array(
        z.object({
          id: z.string().uuid(),
          orderNumber: z.string(),
          confirmedAt: z.string().datetime().nullable(),
          subtotalSantim: z.number().int(),
          customerFeeSantim: z.number().int(),
          cafeFeeSantim: z.number().int(),
          platformCommissionSantim: z.number().int(),
        }),
      ),
    }),
  );

  const authErrorResponses = {
    401: {
      description: "Authentication required.",
      content: { "application/json": { schema: errorResponseRef } },
    },
    403: {
      description: "Requires CAFE_ADMIN role and matching cafeId ownership.",
      content: { "application/json": { schema: errorResponseRef } },
    },
  };

  // 1. GET /api/v1/cafe/profile
  registry.registerPath({
    method: "get",
    path: "/api/v1/cafe/profile",
    tags: ["Cafe Admin"],
    summary: "Get assigned cafe profile & bank accounts",
    description:
      "Returns the assigned cafe's profile, read-only commission mode, setup checklist, resolved public image URLs, and bank/Telebirr accounts.",
    security: authSecurity,
    responses: {
      200: {
        description: "Assigned cafe profile.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: CafeProfileSchema,
            }),
          },
        },
      },
      ...authErrorResponses,
      404: {
        description: "Assigned cafe not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 2. PATCH /api/v1/cafe/profile
  registry.registerPath({
    method: "patch",
    path: "/api/v1/cafe/profile",
    tags: ["Cafe Admin"],
    summary: "Update cafe profile & operational settings",
    description:
      "Updates cafe metadata, hours, S3 image keys (`logoKey`, `coverImageKey`), kitchen capacity, lead minutes, and order acceptance status. `commissionMode` is read-only.",
    security: authSecurity,
    request: {
      body: {
        required: true,
        content: {
          "application/json": {
            schema: UpdateCafeProfileRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Updated cafe profile.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: CafeProfileSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error or invalid S3 key prefix.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      409: {
        description: "Cannot enable accepting orders before setup checklist is complete.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 3. POST /api/v1/cafe/bank-accounts
  registry.registerPath({
    method: "post",
    path: "/api/v1/cafe/bank-accounts",
    tags: ["Cafe Admin"],
    summary: "Add bank or mobile money account",
    description: "Adds a new CBE/Telebirr/bank payout account for the assigned cafe.",
    security: authSecurity,
    request: {
      body: {
        required: true,
        content: {
          "application/json": {
            schema: CreateBankAccountRequestRef,
          },
        },
      },
    },
    responses: {
      201: {
        description: "Bank account created.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: BankAccountSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
    },
  });

  // 4. PATCH /api/v1/cafe/bank-accounts/{id}
  registry.registerPath({
    method: "patch",
    path: "/api/v1/cafe/bank-accounts/{id}",
    tags: ["Cafe Admin"],
    summary: "Update bank account",
    description: "Updates or toggles active status of an existing cafe bank account.",
    security: authSecurity,
    request: {
      params: bankAccountIdParamSchema,
      body: {
        required: true,
        content: {
          "application/json": {
            schema: UpdateBankAccountRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Updated bank account.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: BankAccountSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      404: {
        description: "Bank account not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      409: {
        description: "Cannot deactivate last active bank account while accepting orders.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 5. DELETE /api/v1/cafe/bank-accounts/{id}
  registry.registerPath({
    method: "delete",
    path: "/api/v1/cafe/bank-accounts/{id}",
    tags: ["Cafe Admin"],
    summary: "Delete bank account",
    description: "Deletes a bank account owned by the assigned cafe.",
    security: authSecurity,
    request: {
      params: bankAccountIdParamSchema,
    },
    responses: {
      204: {
        description: "Bank account deleted.",
      },
      ...authErrorResponses,
      404: {
        description: "Bank account not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      409: {
        description: "Cannot delete last active bank account while accepting orders.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 6. GET /api/v1/cafe/menu
  registry.registerPath({
    method: "get",
    path: "/api/v1/cafe/menu",
    tags: ["Cafe Admin"],
    summary: "List cafe menu items",
    description:
      "Lists all menu items for the assigned cafe (including unavailable and archived items), with optional filters.",
    security: authSecurity,
    request: {
      query: cafeMenuQuerySchema,
    },
    responses: {
      200: {
        description: "Menu item list.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: z.array(CafeMenuItemSchema),
            }),
          },
        },
      },
      ...authErrorResponses,
    },
  });

  // 7. POST /api/v1/cafe/menu
  registry.registerPath({
    method: "post",
    path: "/api/v1/cafe/menu",
    tags: ["Cafe Admin"],
    summary: "Create menu item",
    description:
      "Creates a new menu item for the assigned cafe. Prices are stored as integer santim (`1 ETB = 100 santim`), and `imageKey` stores only the S3 object key.",
    security: authSecurity,
    request: {
      body: {
        required: true,
        content: {
          "application/json": {
            schema: CreateMenuItemRequestRef,
          },
        },
      },
    },
    responses: {
      201: {
        description: "Menu item created.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: CafeMenuItemSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error or invalid S3 key / inactive category.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      404: {
        description: "Category not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 8. PATCH /api/v1/cafe/menu/{id}
  registry.registerPath({
    method: "patch",
    path: "/api/v1/cafe/menu/{id}",
    tags: ["Cafe Admin"],
    summary: "Update or archive menu item",
    description:
      "Updates menu item fields, availability (`isAvailable`), or archives it (`isArchived`).",
    security: authSecurity,
    request: {
      params: menuItemIdParamSchema,
      body: {
        required: true,
        content: {
          "application/json": {
            schema: UpdateMenuItemRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Updated menu item.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: CafeMenuItemSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      404: {
        description: "Menu item or category not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 9. GET /api/v1/cafe/orders
  registry.registerPath({
    method: "get",
    path: "/api/v1/cafe/orders",
    tags: ["Cafe Admin"],
    summary: "List cafe orders with proof URLs",
    description:
      "Lists paginated cafe orders filterable by `status`, `pickupMode`, and `date` (YYYY-MM-DD in Africa/Addis_Ababa). Includes customer contact info and short-lived presigned GET URLs for payment proof screenshots.",
    security: authSecurity,
    request: {
      query: cafeOrdersQuerySchema,
    },
    responses: {
      200: {
        description: "Paginated cafe orders.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: z.array(CafeOrderSchema),
              meta: PaginationMetaSchema,
            }),
          },
        },
      },
      ...authErrorResponses,
    },
  });

  // 10. PATCH /api/v1/cafe/orders/{id}/verify-payment
  registry.registerPath({
    method: "patch",
    path: "/api/v1/cafe/orders/{id}/verify-payment",
    tags: ["Cafe Admin"],
    summary: "Approve or reject customer payment proof",
    description:
      "Atomically verifies a `PAYMENT_SUBMITTED` order. `APPROVE` sets status `CONFIRMED`, marks `isCommissionBillable = true`, and calculates live queue ETA. `REJECT` sets `REJECTED` with `rejectionReason`.",
    security: authSecurity,
    request: {
      params: orderIdParamSchema,
      body: {
        required: true,
        content: {
          "application/json": {
            schema: VerifyPaymentRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Order payment decision applied.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: CafeOrderSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      404: {
        description: "Order not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      409: {
        description: "Order is not in PAYMENT_SUBMITTED status.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 11. PATCH /api/v1/cafe/orders/{id}/status
  registry.registerPath({
    method: "patch",
    path: "/api/v1/cafe/orders/{id}/status",
    tags: ["Cafe Admin"],
    summary: "Advance cafe order status",
    description:
      "Advances an order through kitchen stages (`PREPARING`, `ALMOST_READY`, `READY`, `COMPLETED`) or cancels a confirmed/preparing order (`CANCELLED` with reason).",
    security: authSecurity,
    request: {
      params: orderIdParamSchema,
      body: {
        required: true,
        content: {
          "application/json": {
            schema: UpdateCafeOrderStatusRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Order status updated.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: CafeOrderSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      404: {
        description: "Order not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      409: {
        description: "Invalid order status transition.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 12. POST /api/v1/cafe/orders/verify-qr
  registry.registerPath({
    method: "post",
    path: "/api/v1/cafe/orders/verify-qr",
    tags: ["Cafe Admin"],
    summary: "Verify customer QR token or pickup code",
    description:
      "Verifies an HMAC-signed `qrToken` or 6-character `pickupCode`, enforces cafe ownership and eligible status, and atomically marks the order `COMPLETED`.",
    security: authSecurity,
    request: {
      body: {
        required: true,
        content: {
          "application/json": {
            schema: VerifyQrRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Pickup verified and order marked COMPLETED.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: z.object({
                verifiedVia: z.enum(["QR_TOKEN", "PICKUP_CODE"]),
                order: CafeOrderSchema,
              }),
            }),
          },
        },
      },
      400: {
        description: "Invalid QR token signature or validation error.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      404: {
        description: "No matching order found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      409: {
        description: "Order already completed or not eligible for pickup.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });

  // 13. GET /api/v1/cafe/settlements
  registry.registerPath({
    method: "get",
    path: "/api/v1/cafe/settlements",
    tags: ["Cafe Admin"],
    summary: "List nightly 10 PM EAT commission settlements",
    description:
      "Lists daily commission statements for the assigned cafe with itemized billable orders, current unsettled accrual summary, commission mode, and `ontime.et` platform bank details.",
    security: authSecurity,
    request: {
      query: cafeSettlementsQuerySchema,
    },
    responses: {
      200: {
        description: "Paginated settlement statements and platform payout details.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: z.object({
                commissionMode: commissionModeSchema,
                platformAccounts: z.array(
                  z.object({
                    provider: z.string(),
                    accountName: z.string(),
                    accountNumber: z.string(),
                    instructions: z.string().optional(),
                  }),
                ),
                unsettledSummary: z.object({
                  billableOrderCount: z.number().int(),
                  totalCommissionSantim: z.number().int(),
                  totalCommissionEtb: z.string(),
                }),
                items: z.array(CafeSettlementItemSchema),
              }),
              meta: PaginationMetaSchema,
            }),
          },
        },
      },
      ...authErrorResponses,
    },
  });

  // 14. POST /api/v1/cafe/settlements/{id}/proof
  registry.registerPath({
    method: "post",
    path: "/api/v1/cafe/settlements/{id}/proof",
    tags: ["Cafe Admin"],
    summary: "Submit nightly settlement payment proof",
    description:
      "Submits the S3 `proofScreenshotKey` and optional transaction reference for a `PENDING` or `DISPUTED` settlement, transitioning it to `PROOF_SUBMITTED`.",
    security: authSecurity,
    request: {
      params: settlementIdParamSchema,
      body: {
        required: true,
        content: {
          "application/json": {
            schema: SubmitSettlementProofRequestRef,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Settlement proof submitted.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.literal(true),
              data: CafeSettlementItemSchema,
            }),
          },
        },
      },
      400: {
        description: "Validation error or invalid S3 key prefix.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      ...authErrorResponses,
      404: {
        description: "Settlement record not found.",
        content: { "application/json": { schema: errorResponseRef } },
      },
      409: {
        description: "Settlement is not in PENDING or DISPUTED status.",
        content: { "application/json": { schema: errorResponseRef } },
      },
    },
  });
}
