import { describe, expect, it } from "vitest";
import {
  buildS3ObjectKey,
  calculateCommissionSplit,
  calculateOrderEta,
  formatEtb,
  isSafeS3Key,
  isValidKeyForPrefix,
  isValidOrderTransition,
  s3ObjectKeySchema,
  verifyPaymentSchema,
  verifyQrSchema,
} from "../index.js";

describe("@workspace/shared domain helpers", () => {
  it("computes 5.00 ETB commission split across all 3 modes", () => {
    expect(calculateCommissionSplit(10000, "CUSTOMER_PAYS")).toEqual({
      customerFeeSantim: 500,
      cafeFeeSantim: 0,
      platformCommissionSantim: 500,
      totalSantim: 10500,
    });

    expect(calculateCommissionSplit(10000, "SPLIT")).toEqual({
      customerFeeSantim: 250,
      cafeFeeSantim: 250,
      platformCommissionSantim: 500,
      totalSantim: 10250,
    });

    expect(calculateCommissionSplit(10000, "CAFE_ABSORBS")).toEqual({
      customerFeeSantim: 0,
      cafeFeeSantim: 500,
      platformCommissionSantim: 500,
      totalSantim: 10000,
    });
  });

  it("formats santim into ETB display strings", () => {
    expect(formatEtb(500)).toBe("5.00 ETB");
    expect(formatEtb(14550)).toBe("145.50 ETB");
  });

  it("calculates deterministic ASAP and SCHEDULED order ETAs", () => {
    const now = new Date("2026-12-01T09:00:00.000Z");

    const asapEta = calculateOrderEta({
      items: [
        { estimatedPrepMinutes: 10, quantity: 2 },
        { estimatedPrepMinutes: 15, quantity: 1 },
      ],
      activeQueue: [
        {
          status: "CONFIRMED",
          pickupMode: "ASAP",
          basePrepMinutes: 12,
          estimatedReadyAt: null,
          scheduledFor: null,
        },
        {
          status: "PREPARING",
          pickupMode: "ASAP",
          basePrepMinutes: 10,
          estimatedReadyAt: new Date(now.getTime() + 6 * 60_000),
          scheduledFor: null,
        },
        {
          // Scheduled far in future: does not delay ASAP queue
          status: "CONFIRMED",
          pickupMode: "SCHEDULED",
          basePrepMinutes: 15,
          estimatedReadyAt: new Date(now.getTime() + 180 * 60_000),
          scheduledFor: new Date(now.getTime() + 180 * 60_000),
        },
      ],
      concurrentCapacity: 2,
      now,
    });

    // basePrepMinutes = max(10,15) + 2*(3-2) = 17
    // queueDelayMinutes = ceil((12 + 6) / 2) = 9
    expect(asapEta.basePrepMinutes).toBe(17);
    expect(asapEta.queueDelayMinutes).toBe(9);
    expect(asapEta.estimatedReadyAt.getTime()).toBe(
      now.getTime() + 26 * 60_000,
    );

    const scheduledFor = new Date(now.getTime() + 120 * 60_000);
    const scheduledEta = calculateOrderEta({
      items: [{ estimatedPrepMinutes: 20, quantity: 1 }],
      activeQueue: [],
      concurrentCapacity: 3,
      now,
      scheduledFor,
    });

    expect(scheduledEta.queueDelayMinutes).toBe(0);
    expect(scheduledEta.estimatedReadyAt.getTime()).toBe(scheduledFor.getTime());
    expect(scheduledEta.cookStartAt.getTime()).toBe(
      scheduledFor.getTime() - 20 * 60_000,
    );
  });

  it("enforces order status state transitions by role", () => {
    expect(
      isValidOrderTransition("PAYMENT_SUBMITTED", "CONFIRMED", "CAFE_ADMIN"),
    ).toBe(true);
    expect(
      isValidOrderTransition("AWAITING_PAYMENT", "READY", "CAFE_ADMIN"),
    ).toBe(false);
    expect(
      isValidOrderTransition("COMPLETED", "READY", "CAFE_ADMIN"),
    ).toBe(false);
    expect(
      isValidOrderTransition("AWAITING_PAYMENT", "CANCELLED", "CUSTOMER"),
    ).toBe(true);
    expect(
      isValidOrderTransition("CONFIRMED", "CANCELLED", "CUSTOMER"),
    ).toBe(false);
  });

  it("validates S3 object keys and rejects URLs or path traversal", () => {
    const key = buildS3ObjectKey({
      purpose: "MENU_ITEM",
      entityId: "550e8400-e29b-41d4-a716-446655440000",
      contentType: "image/webp",
      objectId: "abc-123",
    });

    expect(key).toBe(
      "public/menu/550e8400-e29b-41d4-a716-446655440000/abc-123.webp",
    );
    expect(isSafeS3Key(key)).toBe(true);
    expect(
      isValidKeyForPrefix(
        key,
        "public/menu/550e8400-e29b-41d4-a716-446655440000/",
      ),
    ).toBe(true);

    expect(isSafeS3Key("https://cdn.example.com/public/menu/1.png")).toBe(false);
    expect(isSafeS3Key("/public/menu/1.png")).toBe(false);
    expect(isSafeS3Key("public/menu/../secret.png")).toBe(false);
    expect(s3ObjectKeySchema.safeParse("http://localhost:9000/a.png").success).toBe(
      false,
    );
  });

  it("validates payment rejection reasons and QR lookup payloads", () => {
    expect(verifyPaymentSchema.safeParse({ decision: "REJECT" }).success).toBe(
      false,
    );
    expect(
      verifyPaymentSchema.safeParse({
        decision: "REJECT",
        rejectionReason: "Amount mismatch",
      }).success,
    ).toBe(true);

    expect(verifyQrSchema.safeParse({}).success).toBe(false);
    const parsedCode = verifyQrSchema.safeParse({ pickupCode: "ab12cd" });
    expect(parsedCode.success).toBe(true);
    if (parsedCode.success) {
      expect(parsedCode.data.pickupCode).toBe("AB12CD");
    }
  });
});
