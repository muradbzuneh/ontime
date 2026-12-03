import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import type {
  CafeBankAccountRecord,
  CafeRecord,
  CategoryRecord,
  DailySettlementRecord,
  MenuItemRecord,
  OrderItemRecord,
  OrderRecord,
  PaymentProofRecord,
} from "@workspace/db";
import type { AuthSession, AuthUser } from "../config/auth.js";
import {
  createPresignedGetUrl,
  createPresignedPutUrl,
  resolvePublicAssetUrl,
} from "../config/s3.js";
import { createRequireAuth } from "../middleware/auth.js";
import { createErrorHandler } from "../middleware/error-handler.js";
import type {
  CafeAdminRepository,
  CafeMenuItemRow,
  CafeOrderDetailsRow,
  CafeProfileBundle,
  SettlementDetailsRow,
} from "../modules/cafe-admin/cafe-admin.repository.js";
import { createCafeAdminRouter } from "../modules/cafe-admin/cafe-admin.routes.js";
import { createCafeAdminService } from "../modules/cafe-admin/cafe-admin.service.js";
import { signQrToken } from "../utils/qr.js";

const CAMPUS_ID = "00000000-0000-4000-8000-000000000001";
const CAFE_A_ID = "11111111-1111-4111-8111-111111111111";
const CAFE_B_ID = "22222222-2222-4222-8222-222222222222";
const CAT_ID = "33333333-3333-4333-8333-333333333333";
const BANK_A_ID = "44444444-4444-4444-8444-444444444444";
const BANK_B_ID = "55555555-5555-4555-8555-555555555555";
const MENU_A_ID = "66666666-6666-4666-8666-666666666666";
const MENU_B_ID = "77777777-7777-4777-8777-777777777777";
const ORDER_A_ID = "88888888-8888-4888-8888-888888888888";
const ORDER_B_ID = "99999999-9999-4999-8999-999999999999";
const SETTLEMENT_A_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SETTLEMENT_B_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const QR_SECRET = "test-qr-signing-secret-123456";

function makeSession(overrides?: Partial<AuthUser>): AuthSession {
  const now = new Date();
  return {
    session: {
      id: "ses_cafe_1",
      token: "tok_cafe_1",
      userId: overrides?.id ?? "usr_cafe_admin_a",
      expiresAt: new Date(now.getTime() + 60_000),
      createdAt: now,
      updatedAt: now,
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    },
    user: {
      id: "usr_cafe_admin_a",
      name: "Selam Cafe Admin",
      email: "admin@selamcafe.et",
      emailVerified: true,
      image: null,
      role: "CAFE_ADMIN",
      cafeId: CAFE_A_ID,
      onboardingCompleted: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    },
  };
}

function createInMemoryCafeAdminTestHarness() {
  const now = new Date("2026-12-02T10:00:00.000Z");

  const cafes = new Map<string, CafeRecord>([
    [
      CAFE_A_ID,
      {
        id: CAFE_A_ID,
        campusId: CAMPUS_ID,
        name: "Selam Cafe",
        slug: "selam-cafe",
        description: "Block 12 student favorite",
        locationOnCampus: null,
        phoneNumber: "+251911223344",
        logoKey: null,
        coverImageKey: null,
        openingTime: "07:00",
        closingTime: "20:00",
        isAcceptingOrders: false,
        setupCompleted: false,
        maxConcurrentOrders: 3,
        almostReadyLeadMinutes: 5,
        commissionMode: "SPLIT",
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      CAFE_B_ID,
      {
        id: CAFE_B_ID,
        campusId: CAMPUS_ID,
        name: "Tena Cafe",
        slug: "tena-cafe",
        description: null,
        locationOnCampus: "Block 5",
        phoneNumber: "+251922334455",
        logoKey: null,
        coverImageKey: null,
        openingTime: "07:00",
        closingTime: "20:00",
        isAcceptingOrders: true,
        setupCompleted: true,
        maxConcurrentOrders: 3,
        almostReadyLeadMinutes: 5,
        commissionMode: "CUSTOMER_PAYS",
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const bankAccounts = new Map<string, CafeBankAccountRecord>([
    [
      BANK_B_ID,
      {
        id: BANK_B_ID,
        cafeId: CAFE_B_ID,
        providerName: "CBE",
        accountHolderName: "Tena Cafe",
        accountNumberOrPhone: "1000999888777",
        instructions: null,
        isActive: true,
        displayOrder: 0,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const categories = new Map<string, CategoryRecord>([
    [
      CAT_ID,
      {
        id: CAT_ID,
        name: "Breakfast",
        slug: "breakfast",
        description: "Morning dishes",
        iconName: "coffee",
        sortOrder: 1,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const menuItems = new Map<string, MenuItemRecord>([
    [
      MENU_B_ID,
      {
        id: MENU_B_ID,
        cafeId: CAFE_B_ID,
        categoryId: CAT_ID,
        name: "Tena Ful",
        description: "Spiced fava beans",
        imageKey: null,
        priceSantim: 9000,
        estimatedPrepMinutes: 12,
        isAvailable: true,
        isArchived: false,
        averageRatingX100: 450,
        reviewCount: 4,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const orders = new Map<string, OrderRecord>([
    [
      ORDER_A_ID,
      {
        id: ORDER_A_ID,
        orderNumber: "ONT-20261202-0001",
        customerId: "cust_1",
        cafeId: CAFE_A_ID,
        status: "PAYMENT_SUBMITTED",
        pickupMode: "ASAP",
        scheduledFor: null,
        subtotalSantim: 12000,
        commissionModeSnapshot: "SPLIT",
        customerFeeSantim: 250,
        cafeFeeSantim: 250,
        platformCommissionSantim: 500,
        totalSantim: 12250,
        basePrepMinutes: 15,
        estimatedReadyAt: null,
        pickupCode: "K7M9P2",
        qrToken: signQrToken(ORDER_A_ID, QR_SECRET),
        customerNotes: "Less chili",
        rejectionReason: null,
        cancelReason: null,
        isCommissionBillable: false,
        settlementId: null,
        paymentExpiresAt: new Date(now.getTime() + 15 * 60_000),
        confirmedAt: null,
        preparingAt: null,
        almostReadyAt: null,
        readyAt: null,
        completedAt: null,
        completedByUserId: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      ORDER_B_ID,
      {
        id: ORDER_B_ID,
        orderNumber: "ONT-20261202-0002",
        customerId: "cust_2",
        cafeId: CAFE_B_ID,
        status: "READY",
        pickupMode: "ASAP",
        scheduledFor: null,
        subtotalSantim: 9000,
        commissionModeSnapshot: "CUSTOMER_PAYS",
        customerFeeSantim: 500,
        cafeFeeSantim: 0,
        platformCommissionSantim: 500,
        totalSantim: 9500,
        basePrepMinutes: 12,
        estimatedReadyAt: now,
        pickupCode: "XYZ789",
        qrToken: signQrToken(ORDER_B_ID, QR_SECRET),
        customerNotes: null,
        rejectionReason: null,
        cancelReason: null,
        isCommissionBillable: true,
        settlementId: null,
        paymentExpiresAt: now,
        confirmedAt: now,
        preparingAt: now,
        almostReadyAt: now,
        readyAt: now,
        completedAt: null,
        completedByUserId: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const orderItems = new Map<string, OrderItemRecord[]>([
    [
      ORDER_A_ID,
      [
        {
          id: "oi_1",
          orderId: ORDER_A_ID,
          menuItemId: MENU_A_ID,
          itemNameSnapshot: "Special Chechebsa",
          unitPriceSantimSnapshot: 12000,
          prepMinutesSnapshot: 15,
          quantity: 1,
          lineTotalSantim: 12000,
        },
      ],
    ],
    [ORDER_B_ID, []],
  ]);

  const paymentProofs = new Map<string, PaymentProofRecord[]>([
    [
      ORDER_A_ID,
      [
        {
          id: "pp_1",
          orderId: ORDER_A_ID,
          cafeBankAccountId: BANK_A_ID,
          screenshotKey: `private/payment-proofs/${ORDER_A_ID}/receipt.jpg`,
          transactionReference: "FT26337001",
          submittedAt: now,
          reviewedByUserId: null,
          reviewedAt: null,
          reviewDecision: "PENDING",
          reviewNotes: null,
        },
      ],
    ],
    [ORDER_B_ID, []],
  ]);

  const settlements = new Map<string, DailySettlementRecord>([
    [
      SETTLEMENT_A_ID,
      {
        id: SETTLEMENT_A_ID,
        cafeId: CAFE_A_ID,
        settlementDate: "2026-12-01",
        billableOrderCount: 4,
        totalCommissionSantim: 2000,
        customerCollectedFeeSantim: 1000,
        cafeAbsorbedFeeSantim: 1000,
        status: "PENDING",
        proofScreenshotKey: null,
        transactionReference: null,
        submittedAt: null,
        verifiedAt: null,
        verifiedByUserId: null,
        notes: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      SETTLEMENT_B_ID,
      {
        id: SETTLEMENT_B_ID,
        cafeId: CAFE_B_ID,
        settlementDate: "2026-12-01",
        billableOrderCount: 2,
        totalCommissionSantim: 1000,
        customerCollectedFeeSantim: 1000,
        cafeAbsorbedFeeSantim: 0,
        status: "PENDING",
        proofScreenshotKey: null,
        transactionReference: null,
        submittedAt: null,
        verifiedAt: null,
        verifiedByUserId: null,
        notes: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const notifications: Array<{ userId: string; type: string; body: string }> = [];

  let bankSeq = 1;
  let menuSeq = 1;

  const repo: CafeAdminRepository = {
    async getCafeProfileBundle(cafeId): Promise<CafeProfileBundle | null> {
      const cafe = cafes.get(cafeId);
      if (!cafe) return null;
      const cafeBanks = Array.from(bankAccounts.values()).filter(
        (b) => b.cafeId === cafeId,
      );
      const cafeMenus = Array.from(menuItems.values()).filter(
        (m) => m.cafeId === cafeId && !m.isArchived && m.isAvailable,
      );
      return {
        cafe,
        campus: {
          id: CAMPUS_ID,
          name: "Addis Ababa Science & Technology University",
          shortCode: "AASTU",
          city: "Addis Ababa",
        },
        bankAccounts: cafeBanks,
        activeBankAccountCount: cafeBanks.filter((b) => b.isActive).length,
        activeMenuItemCount: cafeMenus.length,
      };
    },
    async updateCafeProfile(cafeId, patch) {
      const existing = cafes.get(cafeId);
      if (!existing) return null;
      const updated: CafeRecord = { ...existing, ...patch, updatedAt: new Date() };
      cafes.set(cafeId, updated);
      return updated;
    },
    async syncCafeSetupCompleted(cafeId, setupCompleted) {
      const existing = cafes.get(cafeId);
      if (existing) {
        cafes.set(cafeId, { ...existing, setupCompleted });
      }
    },
    async createBankAccount(cafeId, input) {
      const id =
        bankSeq === 1
          ? BANK_A_ID
          : `44444444-4444-4444-8444-${String(bankSeq).padStart(12, "0")}`;
      bankSeq += 1;
      const record: CafeBankAccountRecord = {
        id,
        cafeId,
        providerName: input.providerName,
        accountHolderName: input.accountHolderName,
        accountNumberOrPhone: input.accountNumberOrPhone,
        instructions: input.instructions ?? null,
        isActive: input.isActive,
        displayOrder: input.displayOrder,
        createdAt: now,
        updatedAt: now,
      };
      bankAccounts.set(id, record);
      return record;
    },
    async findBankAccountById(id) {
      return bankAccounts.get(id) ?? null;
    },
    async countOtherActiveBankAccounts(cafeId, excludeId) {
      return Array.from(bankAccounts.values()).filter(
        (b) => b.cafeId === cafeId && b.isActive && b.id !== excludeId,
      ).length;
    },
    async updateBankAccount(id, cafeId, patch) {
      const existing = bankAccounts.get(id);
      if (!existing || existing.cafeId !== cafeId) return null;
      const updated: CafeBankAccountRecord = {
        ...existing,
        ...patch,
        updatedAt: new Date(),
      };
      bankAccounts.set(id, updated);
      return updated;
    },
    async deleteBankAccount(id, cafeId) {
      const existing = bankAccounts.get(id);
      if (!existing || existing.cafeId !== cafeId) return false;
      return bankAccounts.delete(id);
    },
    async findCategoryById(id) {
      return categories.get(id) ?? null;
    },
    async listCafeMenuItems(cafeId, query): Promise<CafeMenuItemRow[]> {
      return Array.from(menuItems.values())
        .filter((item) => {
          if (item.cafeId !== cafeId) return false;
          if (query.categoryId && item.categoryId !== query.categoryId)
            return false;
          if (
            query.isAvailable !== undefined &&
            item.isAvailable !== (query.isAvailable === "true")
          )
            return false;
          if (
            query.isArchived !== undefined &&
            item.isArchived !== (query.isArchived === "true")
          )
            return false;
          if (
            query.q &&
            !item.name.toLowerCase().includes(query.q.toLowerCase())
          )
            return false;
          return true;
        })
        .map((item) => {
          const cat = categories.get(item.categoryId)!;
          return {
            item,
            category: { id: cat.id, name: cat.name, slug: cat.slug },
          };
        });
    },
    async findMenuItemById(id) {
      return menuItems.get(id) ?? null;
    },
    async createMenuItem(cafeId, input): Promise<CafeMenuItemRow> {
      const id =
        menuSeq === 1
          ? MENU_A_ID
          : `66666666-6666-4666-8666-${String(menuSeq).padStart(12, "0")}`;
      menuSeq += 1;
      const record: MenuItemRecord = {
        id,
        cafeId,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description ?? null,
        imageKey: input.imageKey ?? null,
        priceSantim: input.priceSantim,
        estimatedPrepMinutes: input.estimatedPrepMinutes,
        isAvailable: input.isAvailable,
        isArchived: false,
        averageRatingX100: 0,
        reviewCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      menuItems.set(id, record);
      const cat = categories.get(input.categoryId)!;
      return {
        item: record,
        category: { id: cat.id, name: cat.name, slug: cat.slug },
      };
    },
    async updateMenuItem(id, cafeId, patch) {
      const existing = menuItems.get(id);
      if (!existing || existing.cafeId !== cafeId) return null;
      const updated: MenuItemRecord = {
        ...existing,
        ...patch,
        updatedAt: new Date(),
      };
      menuItems.set(id, updated);
      const cat = categories.get(updated.categoryId)!;
      return {
        item: updated,
        category: { id: cat.id, name: cat.name, slug: cat.slug },
      };
    },
    async listCafeOrders(cafeId, query) {
      const matched = Array.from(orders.values()).filter((o) => {
        if (o.cafeId !== cafeId) return false;
        if (query.status && o.status !== query.status) return false;
        if (query.pickupMode && o.pickupMode !== query.pickupMode) return false;
        return true;
      });
      const start = (query.page - 1) * query.limit;
      const sliced = matched.slice(start, start + query.limit);
      const rows: CafeOrderDetailsRow[] = sliced.map((order) => ({
        order,
        customer: {
          id: order.customerId,
          name: "Abebe Kebede",
          email: "abebe@aastu.edu.et",
          phoneNumber: "+251911000111",
        },
        items: orderItems.get(order.id) ?? [],
        paymentProofs: paymentProofs.get(order.id) ?? [],
      }));
      return { rows, total: matched.length };
    },
    async findOrderById(id) {
      return orders.get(id) ?? null;
    },
    async findOrderByQrToken(qrToken) {
      return (
        Array.from(orders.values()).find((o) => o.qrToken === qrToken) ?? null
      );
    },
    async findOrderByPickupCode(cafeId, pickupCode) {
      return (
        Array.from(orders.values()).find(
          (o) => o.cafeId === cafeId && o.pickupCode === pickupCode,
        ) ?? null
      );
    },
    async getOrderDetails(orderId) {
      const order = orders.get(orderId);
      if (!order) return null;
      return {
        order,
        customer: {
          id: order.customerId,
          name: "Abebe Kebede",
          email: "abebe@aastu.edu.et",
          phoneNumber: "+251911000111",
        },
        items: orderItems.get(orderId) ?? [],
        paymentProofs: paymentProofs.get(orderId) ?? [],
      };
    },
    async listActiveQueueOrders(cafeId, excludeOrderId) {
      return Array.from(orders.values()).filter(
        (o) =>
          o.cafeId === cafeId &&
          o.id !== excludeOrderId &&
          (o.status === "CONFIRMED" ||
            o.status === "PREPARING" ||
            o.status === "ALMOST_READY"),
      );
    },
    async approveOrderPayment({
      orderId,
      cafeId,
      reviewerUserId,
      estimatedReadyAt,
      now: ts,
    }) {
      const order = orders.get(orderId);
      if (
        !order ||
        order.cafeId !== cafeId ||
        order.status !== "PAYMENT_SUBMITTED"
      ) {
        return null;
      }
      const updated: OrderRecord = {
        ...order,
        status: "CONFIRMED",
        isCommissionBillable: true,
        confirmedAt: ts,
        estimatedReadyAt,
        updatedAt: ts,
      };
      orders.set(orderId, updated);
      const proofs = (paymentProofs.get(orderId) ?? []).map((p) =>
        p.reviewDecision === "PENDING"
          ? {
              ...p,
              reviewDecision: "APPROVED" as const,
              reviewedByUserId: reviewerUserId,
              reviewedAt: ts,
            }
          : p,
      );
      paymentProofs.set(orderId, proofs);
      notifications.push({
        userId: updated.customerId,
        type: "ORDER_CONFIRMED",
        body: updated.orderNumber,
      });
      return updated;
    },
    async rejectOrderPayment({
      orderId,
      cafeId,
      reviewerUserId,
      rejectionReason,
      now: ts,
    }) {
      const order = orders.get(orderId);
      if (
        !order ||
        order.cafeId !== cafeId ||
        order.status !== "PAYMENT_SUBMITTED"
      ) {
        return null;
      }
      const updated: OrderRecord = {
        ...order,
        status: "REJECTED",
        isCommissionBillable: false,
        rejectionReason,
        updatedAt: ts,
      };
      orders.set(orderId, updated);
      const proofs = (paymentProofs.get(orderId) ?? []).map((p) =>
        p.reviewDecision === "PENDING"
          ? {
              ...p,
              reviewDecision: "REJECTED" as const,
              reviewedByUserId: reviewerUserId,
              reviewedAt: ts,
              reviewNotes: rejectionReason,
            }
          : p,
      );
      paymentProofs.set(orderId, proofs);
      notifications.push({
        userId: updated.customerId,
        type: "PAYMENT_REJECTED",
        body: rejectionReason,
      });
      return updated;
    },
    async transitionOrderStatus({
      orderId,
      cafeId,
      fromStatuses,
      toStatus,
      now: ts,
      actorUserId,
      estimatedReadyAt,
      cancelReason,
      notification,
    }) {
      const order = orders.get(orderId);
      if (
        !order ||
        order.cafeId !== cafeId ||
        !fromStatuses.includes(order.status)
      ) {
        return null;
      }
      const updated: OrderRecord = {
        ...order,
        status: toStatus,
        updatedAt: ts,
        ...(toStatus === "PREPARING"
          ? {
              preparingAt: ts,
              ...(estimatedReadyAt ? { estimatedReadyAt } : {}),
            }
          : {}),
        ...(toStatus === "ALMOST_READY" ? { almostReadyAt: ts } : {}),
        ...(toStatus === "READY" ? { readyAt: ts } : {}),
        ...(toStatus === "COMPLETED"
          ? { completedAt: ts, completedByUserId: actorUserId }
          : {}),
        ...(toStatus === "CANCELLED"
          ? { cancelReason: cancelReason ?? null }
          : {}),
      };
      orders.set(orderId, updated);
      notifications.push({
        userId: notification.userId,
        type: notification.type,
        body: notification.body,
      });
      return updated;
    },
    async listCafeSettlements(cafeId, query) {
      const matched = Array.from(settlements.values()).filter((s) => {
        if (s.cafeId !== cafeId) return false;
        if (query.status && s.status !== query.status) return false;
        return true;
      });
      const rows: SettlementDetailsRow[] = matched.map((settlement) => ({
        settlement,
        orders: [
          {
            id: ORDER_A_ID,
            orderNumber: "ONT-20261201-0009",
            confirmedAt: now,
            subtotalSantim: 10000,
            customerFeeSantim: 250,
            cafeFeeSantim: 250,
            platformCommissionSantim: 500,
          },
        ],
      }));
      const unsettled = Array.from(orders.values()).filter(
        (o) =>
          o.cafeId === cafeId &&
          o.isCommissionBillable &&
          o.settlementId === null,
      );
      return {
        rows,
        total: matched.length,
        unsettledCount: unsettled.length,
        unsettledCommissionSantim: unsettled.reduce(
          (sum, o) => sum + o.platformCommissionSantim,
          0,
        ),
      };
    },
    async findSettlementById(id) {
      return settlements.get(id) ?? null;
    },
    async submitSettlementProof({ settlementId, cafeId, input, now: ts }) {
      const existing = settlements.get(settlementId);
      if (
        !existing ||
        existing.cafeId !== cafeId ||
        (existing.status !== "PENDING" && existing.status !== "DISPUTED")
      ) {
        return null;
      }
      const updated: DailySettlementRecord = {
        ...existing,
        status: "PROOF_SUBMITTED",
        proofScreenshotKey: input.proofScreenshotKey,
        transactionReference: input.transactionReference ?? null,
        notes: input.notes ?? null,
        submittedAt: ts,
        updatedAt: ts,
      };
      settlements.set(settlementId, updated);
      return updated;
    },
  };

  const service = createCafeAdminService({
    repo,
    s3: {
      createPresignedPutUrl,
      createPresignedGetUrl,
      resolvePublicAssetUrl,
      checkConnection: async () => true,
    },
    qrSecret: QR_SECRET,
    platformAccounts: [
      {
        provider: "CBE",
        accountName: "ontime.et",
        accountNumber: "1000000000000",
      },
    ],
    now: () => now,
  });

  function buildApp(session: AuthSession | null) {
    const app = express();
    app.use(express.json());
    app.use(
      "/api/v1/cafe",
      createCafeAdminRouter({
        requireAuthMiddleware: createRequireAuth(async () => session),
        cafeAdminService: service,
      }),
    );
    app.use(createErrorHandler({ isProduction: false }));
    return app;
  }

  return { buildApp, cafes, orders, notifications };
}

describe("Cafe Admin API (/api/v1/cafe)", () => {
  it("enforces authentication, CAFE_ADMIN role, and assigned cafeId", async () => {
    const { buildApp } = createInMemoryCafeAdminTestHarness();

    const anonRes = await request(buildApp(null)).get("/api/v1/cafe/profile");
    expect(anonRes.status).toBe(401);

    const customerRes = await request(
      buildApp(makeSession({ role: "CUSTOMER", cafeId: null })),
    ).get("/api/v1/cafe/profile");
    expect(customerRes.status).toBe(403);

    const unassignedRes = await request(
      buildApp(makeSession({ role: "CAFE_ADMIN", cafeId: null })),
    ).get("/api/v1/cafe/profile");
    expect(unassignedRes.status).toBe(403);
  });

  it("manages cafe setup checklist, S3 keys (never URLs), and bank accounts", async () => {
    const { buildApp, cafes } = createInMemoryCafeAdminTestHarness();
    const app = buildApp(makeSession());

    // Initial profile has incomplete checklist
    const initialRes = await request(app).get("/api/v1/cafe/profile");
    expect(initialRes.status).toBe(200);
    expect(initialRes.body.data.commissionMode).toBe("SPLIT");
    expect(initialRes.body.data.setupCompleted).toBe(false);
    expect(initialRes.body.data.setupChecklist).toEqual({
      hasProfileDetails: false,
      hasActiveBankAccount: false,
      hasMenuItem: false,
    });

    // Cannot start accepting orders before setup checklist is complete
    const prematureOpenRes = await request(app)
      .patch("/api/v1/cafe/profile")
      .send({ isAcceptingOrders: true });
    expect(prematureOpenRes.status).toBe(409);

    // Rejects full URL instead of S3 key
    const urlLogoRes = await request(app)
      .patch("/api/v1/cafe/profile")
      .send({ logoKey: "https://cdn.example.com/logo.png" });
    expect(urlLogoRes.status).toBe(400);

    // Rejects another cafe's prefix
    const wrongPrefixRes = await request(app)
      .patch("/api/v1/cafe/profile")
      .send({ logoKey: `public/cafes/${CAFE_B_ID}/logo.png` });
    expect(wrongPrefixRes.status).toBe(400);

    // Rejects invalid hours
    const badHoursRes = await request(app)
      .patch("/api/v1/cafe/profile")
      .send({ openingTime: "21:00" });
    expect(badHoursRes.status).toBe(400);

    // Valid profile update stores only S3 key in DB and resolves logoUrl dynamically
    const validLogoKey = `public/cafes/${CAFE_A_ID}/logo-1.webp`;
    const patchProfileRes = await request(app)
      .patch("/api/v1/cafe/profile")
      .send({
        locationOnCampus: "Block 12 Ground Floor",
        logoKey: validLogoKey,
        maxConcurrentOrders: 4,
      });
    expect(patchProfileRes.status).toBe(200);
    expect(patchProfileRes.body.data.logoKey).toBe(validLogoKey);
    expect(patchProfileRes.body.data.logoUrl).toBe(
      `http://localhost:9000/ontime-uploads/${validLogoKey}`,
    );
    expect(cafes.get(CAFE_A_ID)?.logoKey).toBe(validLogoKey);

    // Add bank account
    const bankRes = await request(app).post("/api/v1/cafe/bank-accounts").send({
      providerName: "Telebirr",
      accountHolderName: "Selam Cafe",
      accountNumberOrPhone: "0911223344",
    });
    expect(bankRes.status).toBe(201);
    expect(bankRes.body.data.id).toBe(BANK_A_ID);

    // Cannot mutate Cafe B's bank account
    const crossBankRes = await request(app)
      .patch(`/api/v1/cafe/bank-accounts/${BANK_B_ID}`)
      .send({ isActive: false });
    expect(crossBankRes.status).toBe(403);

    // Add menu item -> completes setup checklist -> allows accepting orders
    const menuRes = await request(app).post("/api/v1/cafe/menu").send({
      name: "Special Chechebsa",
      categoryId: CAT_ID,
      priceSantim: 12000,
      estimatedPrepMinutes: 15,
      imageKey: `public/menu/${CAFE_A_ID}/chechebsa.webp`,
    });
    expect(menuRes.status).toBe(201);
    expect(menuRes.body.data.priceEtb).toBe("120.00 ETB");
    expect(menuRes.body.data.imageUrl).toBe(
      `http://localhost:9000/ontime-uploads/public/menu/${CAFE_A_ID}/chechebsa.webp`,
    );

    const openRes = await request(app)
      .patch("/api/v1/cafe/profile")
      .send({ isAcceptingOrders: true });
    expect(openRes.status).toBe(200);
    expect(openRes.body.data.setupCompleted).toBe(true);
    expect(openRes.body.data.isAcceptingOrders).toBe(true);

    // Cannot deactivate or delete the last active bank account while accepting orders
    const deactivateLastRes = await request(app)
      .patch(`/api/v1/cafe/bank-accounts/${BANK_A_ID}`)
      .send({ isActive: false });
    expect(deactivateLastRes.status).toBe(409);

    const deleteLastRes = await request(app).delete(
      `/api/v1/cafe/bank-accounts/${BANK_A_ID}`,
    );
    expect(deleteLastRes.status).toBe(409);

    // Pause cafe -> now bank account can be deleted
    await request(app)
      .patch("/api/v1/cafe/profile")
      .send({ isAcceptingOrders: false });
    const deleteOkRes = await request(app).delete(
      `/api/v1/cafe/bank-accounts/${BANK_A_ID}`,
    );
    expect(deleteOkRes.status).toBe(204);
  });

  it("manages cafe menu filtering, updates, archiving, and tenant isolation", async () => {
    const { buildApp } = createInMemoryCafeAdminTestHarness();
    const app = buildApp(makeSession());

    await request(app).post("/api/v1/cafe/menu").send({
      name: "Shiro Tegamino",
      categoryId: CAT_ID,
      priceSantim: 11000,
      estimatedPrepMinutes: 14,
    });

    const listRes = await request(app)
      .get("/api/v1/cafe/menu")
      .query({ q: "shiro" });
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].name).toBe("Shiro Tegamino");

    // Cross-cafe menu edit forbidden
    const crossMenuRes = await request(app)
      .patch(`/api/v1/cafe/menu/${MENU_B_ID}`)
      .send({ isAvailable: false });
    expect(crossMenuRes.status).toBe(403);

    // Archiving sets isAvailable = false automatically
    const archiveRes = await request(app)
      .patch(`/api/v1/cafe/menu/${MENU_A_ID}`)
      .send({ isArchived: true });
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.data.isArchived).toBe(true);
    expect(archiveRes.body.data.isAvailable).toBe(false);
  });

  it("verifies payment atomically, transitions statuses, and verifies QR/pickup codes", async () => {
    const { buildApp, orders } = createInMemoryCafeAdminTestHarness();
    const app = buildApp(makeSession());

    // List orders includes presigned GET URL for payment proof
    const listOrdersRes = await request(app)
      .get("/api/v1/cafe/orders")
      .query({ status: "PAYMENT_SUBMITTED" });
    expect(listOrdersRes.status).toBe(200);
    expect(listOrdersRes.body.data).toHaveLength(1);
    expect(listOrdersRes.body.data[0].paymentProofs[0].screenshotKey).toBe(
      `private/payment-proofs/${ORDER_A_ID}/receipt.jpg`,
    );
    expect(listOrdersRes.body.data[0].paymentProofs[0].screenshotUrl).toContain(
      "X-Amz-Signature=",
    );

    // Approve payment -> CONFIRMED + isCommissionBillable = true + ETA
    const approveRes = await request(app)
      .patch(`/api/v1/cafe/orders/${ORDER_A_ID}/verify-payment`)
      .send({ decision: "APPROVE" });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe("CONFIRMED");
    expect(approveRes.body.data.isCommissionBillable).toBe(true);
    expect(approveRes.body.data.estimatedReadyAt).toBeTruthy();

    // Double-approval is rejected cleanly
    const secondApproveRes = await request(app)
      .patch(`/api/v1/cafe/orders/${ORDER_A_ID}/verify-payment`)
      .send({ decision: "APPROVE" });
    expect(secondApproveRes.status).toBe(409);
    expect(secondApproveRes.body.error.code).toBe("INVALID_STATUS_TRANSITION");

    // Advance status CONFIRMED -> PREPARING -> ALMOST_READY -> READY
    const prepRes = await request(app)
      .patch(`/api/v1/cafe/orders/${ORDER_A_ID}/status`)
      .send({ status: "PREPARING" });
    expect(prepRes.status).toBe(200);
    expect(prepRes.body.data.status).toBe("PREPARING");

    const almostRes = await request(app)
      .patch(`/api/v1/cafe/orders/${ORDER_A_ID}/status`)
      .send({ status: "ALMOST_READY" });
    expect(almostRes.status).toBe(200);

    const readyRes = await request(app)
      .patch(`/api/v1/cafe/orders/${ORDER_A_ID}/status`)
      .send({ status: "READY" });
    expect(readyRes.status).toBe(200);

    // Tampered QR token rejected
    const tamperedQrRes = await request(app)
      .post("/api/v1/cafe/orders/verify-qr")
      .send({ qrToken: `ord_${ORDER_A_ID}.000000000000000000000000` });
    expect(tamperedQrRes.status).toBe(400);

    // Cross-cafe valid QR token forbidden
    const crossCafeQrRes = await request(app)
      .post("/api/v1/cafe/orders/verify-qr")
      .send({ qrToken: orders.get(ORDER_B_ID)!.qrToken });
    expect(crossCafeQrRes.status).toBe(403);

    // Valid QR token marks READY order COMPLETED
    const validQrRes = await request(app)
      .post("/api/v1/cafe/orders/verify-qr")
      .send({ qrToken: orders.get(ORDER_A_ID)!.qrToken });
    expect(validQrRes.status).toBe(200);
    expect(validQrRes.body.data.verifiedVia).toBe("QR_TOKEN");
    expect(validQrRes.body.data.order.status).toBe("COMPLETED");

    // Re-scanning completed QR fails with 409
    const reuseQrRes = await request(app)
      .post("/api/v1/cafe/orders/verify-qr")
      .send({ pickupCode: "K7M9P2" });
    expect(reuseQrRes.status).toBe(409);
  });

  it("lists settlements with platform accounts and submits settlement proof", async () => {
    const { buildApp } = createInMemoryCafeAdminTestHarness();
    const app = buildApp(makeSession());

    const listRes = await request(app).get("/api/v1/cafe/settlements");
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.commissionMode).toBe("SPLIT");
    expect(listRes.body.data.platformAccounts).toHaveLength(1);
    expect(listRes.body.data.items).toHaveLength(1);
    expect(listRes.body.data.items[0].totalCommissionEtb).toBe("20.00 ETB");
    expect(listRes.body.data.items[0].orders).toHaveLength(1);

    // Rejects wrong settlement proof prefix
    const badKeyRes = await request(app)
      .post(`/api/v1/cafe/settlements/${SETTLEMENT_A_ID}/proof`)
      .send({
        proofScreenshotKey: `private/settlement-proofs/${SETTLEMENT_B_ID}/proof.png`,
      });
    expect(badKeyRes.status).toBe(400);

    // Cross-cafe settlement forbidden
    const crossRes = await request(app)
      .post(`/api/v1/cafe/settlements/${SETTLEMENT_B_ID}/proof`)
      .send({
        proofScreenshotKey: `private/settlement-proofs/${SETTLEMENT_B_ID}/proof.png`,
      });
    expect(crossRes.status).toBe(403);

    // Valid proof submission moves PENDING -> PROOF_SUBMITTED
    const proofKey = `private/settlement-proofs/${SETTLEMENT_A_ID}/transfer.png`;
    const submitRes = await request(app)
      .post(`/api/v1/cafe/settlements/${SETTLEMENT_A_ID}/proof`)
      .send({
        proofScreenshotKey: proofKey,
        transactionReference: "FT998877",
        notes: "Paid via CBE",
      });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.data.status).toBe("PROOF_SUBMITTED");
    expect(submitRes.body.data.proofScreenshotKey).toBe(proofKey);
    expect(submitRes.body.data.proofScreenshotUrl).toContain("X-Amz-Signature=");

    // Cannot re-submit while PROOF_SUBMITTED
    const repeatRes = await request(app)
      .post(`/api/v1/cafe/settlements/${SETTLEMENT_A_ID}/proof`)
      .send({ proofScreenshotKey: proofKey });
    expect(repeatRes.status).toBe(409);
  });
});
