import { describe, expect, it } from "vitest";
import {
  createCustomerOrderSchema,
  submitOrderPaymentProofSchema,
  submitOrderReviewSchema,
} from "../index.js";

describe("@workspace/shared order schemas", () => {
  it("validates ASAP and SCHEDULED checkout payloads", () => {
    const asap = createCustomerOrderSchema.safeParse({
      cafeId: "cafe-lounge",
      pickupMode: "ASAP",
      customerName: "Abebe Kebede",
      customerPhone: "+251911223344",
      items: [{ menuItemId: "food-chechebsa", quantity: 2 }],
    });
    expect(asap.success).toBe(true);

    const missingSlot = createCustomerOrderSchema.safeParse({
      cafeId: "cafe-lounge",
      pickupMode: "SCHEDULED",
      scheduledTimeSlot: null,
      customerName: "Abebe Kebede",
      customerPhone: "0911223344",
      items: [{ menuItemId: "food-chechebsa", quantity: 1 }],
    });
    expect(missingSlot.success).toBe(false);

    const withSlot = createCustomerOrderSchema.safeParse({
      cafeId: "cafe-lounge",
      pickupMode: "SCHEDULED",
      scheduledTimeSlot: "12:30",
      customerName: "Abebe Kebede",
      customerPhone: "0911223344",
      items: [{ menuItemId: "food-chechebsa", quantity: 1 }],
    });
    expect(withSlot.success).toBe(true);
  });

  it("validates payment proof submission fields", () => {
    const valid = submitOrderPaymentProofSchema.safeParse({
      cafeBankAccountId: "bank-lounge-telebirr",
      transactionReference: "TXN-904182",
      screenshotUrl: "data:image/png;base64,abc123",
    });
    expect(valid.success).toBe(true);

    const invalidRef = submitOrderPaymentProofSchema.safeParse({
      cafeBankAccountId: "bank-lounge-telebirr",
      transactionReference: "ab",
      screenshotUrl: "data:image/png;base64,abc123",
    });
    expect(invalidRef.success).toBe(false);
  });

  it("validates verified food review rating bounds", () => {
    expect(
      submitOrderReviewSchema.safeParse({
        menuItemId: "food-chechebsa",
        rating: 5,
        comment: "Hot and fast pickup!",
      }).success,
    ).toBe(true);

    expect(
      submitOrderReviewSchema.safeParse({
        menuItemId: "food-chechebsa",
        rating: 6,
      }).success,
    ).toBe(false);
  });
});
