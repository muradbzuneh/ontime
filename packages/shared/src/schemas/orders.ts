import { z } from "zod";
import { ethiopianPhoneSchema, pickupModeSchema } from "./common.js";

export const checkoutOrderItemInputSchema = z.object({
  menuItemId: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(25),
});

export type CheckoutOrderItemInput = z.infer<
  typeof checkoutOrderItemInputSchema
>;

export const createCustomerOrderSchema = z
  .object({
    cafeId: z.string().trim().min(1),
    pickupMode: pickupModeSchema,
    scheduledTimeSlot: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a valid HH:mm time slot.")
      .nullable()
      .optional(),
    customerName: z
      .string()
      .trim()
      .min(2, "Enter your full name for counter pickup.")
      .max(120),
    customerPhone: ethiopianPhoneSchema,
    customerNotes: z
      .string()
      .trim()
      .max(300, "Order notes must be 300 characters or fewer.")
      .nullable()
      .optional(),
    items: z
      .array(checkoutOrderItemInputSchema)
      .min(1, "Add at least one dish to place an order."),
  })
  .refine(
    (data) => {
      if (data.pickupMode === "SCHEDULED") {
        return Boolean(data.scheduledTimeSlot);
      }
      return true;
    },
    {
      message: "Choose a scheduled pickup time.",
      path: ["scheduledTimeSlot"],
    },
  );

export type CreateCustomerOrderInput = z.infer<
  typeof createCustomerOrderSchema
>;

export const submitOrderPaymentProofSchema = z.object({
  cafeBankAccountId: z.string().trim().min(1, "Select the account you paid to."),
  transactionReference: z
    .string()
    .trim()
    .min(4, "Enter at least 4 characters from your bank/Telebirr reference.")
    .max(80)
    .regex(
      /^[A-Za-z0-9\-_./ ]+$/,
      "Reference may only contain letters, numbers, dashes, or slashes.",
    ),
  screenshotUrl: z
    .string()
    .trim()
    .min(1, "Upload your payment confirmation screenshot."),
});

export type SubmitOrderPaymentProofInput = z.infer<
  typeof submitOrderPaymentProofSchema
>;

export const submitOrderReviewSchema = z.object({
  menuItemId: z.string().trim().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(500, "Review comment must be 500 characters or fewer.")
    .optional(),
});

export type SubmitOrderReviewInput = z.infer<typeof submitOrderReviewSchema>;

