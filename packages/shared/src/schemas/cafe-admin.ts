import { z } from "zod";
import { CAFE_ACTIONABLE_ORDER_STATUSES } from "../constants.js";
import { parseHHmmToMinutes } from "../domain.js";
import {
  eatDateStringSchema,
  ethiopianPhoneSchema,
  hhmmTimeSchema,
  orderStatusSchema,
  paginationQuerySchema,
  pickupModeSchema,
  s3ObjectKeySchema,
  settlementStatusSchema,
  uuidSchema,
} from "./common.js";

export const updateCafeProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    locationOnCampus: z.string().trim().min(2).max(200).nullable().optional(),
    phoneNumber: ethiopianPhoneSchema.nullable().optional(),
    openingTime: hhmmTimeSchema.optional(),
    closingTime: hhmmTimeSchema.optional(),
    logoKey: s3ObjectKeySchema.nullable().optional(),
    coverImageKey: s3ObjectKeySchema.nullable().optional(),
    maxConcurrentOrders: z.number().int().min(1).max(50).optional(),
    almostReadyLeadMinutes: z.number().int().min(1).max(30).optional(),
    isAcceptingOrders: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided.",
  })
  .refine(
    (data) => {
      if (data.openingTime && data.closingTime) {
        return (
          parseHHmmToMinutes(data.openingTime) <
          parseHHmmToMinutes(data.closingTime)
        );
      }
      return true;
    },
    {
      message: "Closing time must be later than opening time.",
      path: ["closingTime"],
    },
  );

export type UpdateCafeProfileInput = z.infer<typeof updateCafeProfileSchema>;

export const createBankAccountSchema = z.object({
  providerName: z.string().trim().min(2).max(80),
  accountHolderName: z.string().trim().min(2).max(120),
  accountNumberOrPhone: z.string().trim().min(4).max(60),
  instructions: z.string().trim().max(300).nullable().optional(),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(100).default(0),
});

export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;

export const updateBankAccountSchema = z
  .object({
    providerName: z.string().trim().min(2).max(80).optional(),
    accountHolderName: z.string().trim().min(2).max(120).optional(),
    accountNumberOrPhone: z.string().trim().min(4).max(60).optional(),
    instructions: z.string().trim().max(300).nullable().optional(),
    isActive: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(100).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one bank account field must be provided.",
  });

export type UpdateBankAccountInput = z.infer<typeof updateBankAccountSchema>;

export const bankAccountIdParamSchema = z.object({
  id: uuidSchema,
});

export const cafeMenuQuerySchema = z.object({
  categoryId: uuidSchema.optional(),
  isAvailable: z.enum(["true", "false"]).optional(),
  isArchived: z.enum(["true", "false"]).optional(),
  q: z.string().trim().max(100).optional(),
});

export type CafeMenuQuery = z.infer<typeof cafeMenuQuerySchema>;

export const createMenuItemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  categoryId: uuidSchema,
  priceSantim: z
    .number()
    .int()
    .min(100, "Price must be at least 1.00 ETB (100 santim).")
    .max(50_000_000),
  estimatedPrepMinutes: z.number().int().min(1).max(180),
  imageKey: s3ObjectKeySchema.nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  isAvailable: z.boolean().default(true),
});

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;

export const updateMenuItemSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    categoryId: uuidSchema.optional(),
    priceSantim: z
      .number()
      .int()
      .min(100, "Price must be at least 1.00 ETB (100 santim).")
      .max(50_000_000)
      .optional(),
    estimatedPrepMinutes: z.number().int().min(1).max(180).optional(),
    imageKey: s3ObjectKeySchema.nullable().optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    isAvailable: z.boolean().optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one menu item field must be provided.",
  });

export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;

export const menuItemIdParamSchema = z.object({
  id: uuidSchema,
});

export const cafeOrdersQuerySchema = paginationQuerySchema.extend({
  status: orderStatusSchema.optional(),
  pickupMode: pickupModeSchema.optional(),
  date: eatDateStringSchema.optional(),
});

export type CafeOrdersQuery = z.infer<typeof cafeOrdersQuerySchema>;

export const orderIdParamSchema = z.object({
  id: uuidSchema,
});

export const verifyPaymentSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT"]),
    rejectionReason: z.string().trim().min(3).max(300).optional(),
  })
  .refine(
    (data) => data.decision !== "REJECT" || Boolean(data.rejectionReason),
    {
      message: "Rejection reason is required when rejecting payment proof.",
      path: ["rejectionReason"],
    },
  );

export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;

export const updateCafeOrderStatusSchema = z
  .object({
    status: z.enum(CAFE_ACTIONABLE_ORDER_STATUSES),
    cancelReason: z.string().trim().min(3).max(300).optional(),
  })
  .refine(
    (data) => data.status !== "CANCELLED" || Boolean(data.cancelReason),
    {
      message: "Cancel reason is required when cancelling an order.",
      path: ["cancelReason"],
    },
  );

export type UpdateCafeOrderStatusInput = z.infer<
  typeof updateCafeOrderStatusSchema
>;

export const verifyQrSchema = z
  .object({
    qrToken: z.string().trim().min(10).max(300).optional(),
    pickupCode: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9]{6}$/, "Pickup code must be 6 alphanumeric characters."))
      .optional(),
  })
  .refine((data) => Boolean(data.qrToken || data.pickupCode), {
    message: "Either qrToken or pickupCode must be provided.",
  });

export type VerifyQrInput = z.infer<typeof verifyQrSchema>;

export const cafeSettlementsQuerySchema = paginationQuerySchema.extend({
  status: settlementStatusSchema.optional(),
});

export type CafeSettlementsQuery = z.infer<typeof cafeSettlementsQuerySchema>;

export const settlementIdParamSchema = z.object({
  id: uuidSchema,
});

export const submitSettlementProofSchema = z.object({
  proofScreenshotKey: s3ObjectKeySchema,
  transactionReference: z.string().trim().min(2).max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type SubmitSettlementProofInput = z.infer<
  typeof submitSettlementProofSchema
>;
