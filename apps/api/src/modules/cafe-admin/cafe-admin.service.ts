import type {
  CafeBankAccountRecord,
  DailySettlementRecord,
  OrderRecord,
} from "@workspace/db";
import {
  computeQueueDelayMinutes,
  formatEtb,
  getUploadPrefixForPurpose,
  isValidKeyForPrefix,
  isValidOrderTransition,
  parseHHmmToMinutes,
  type CafeActionableOrderStatus,
  type CafeMenuQuery,
  type CafeOrdersQuery,
  type CafeSettlementsQuery,
  type CreateBankAccountInput,
  type CreateMenuItemInput,
  type OrderStatus,
  type SubmitSettlementProofInput,
  type UpdateBankAccountInput,
  type UpdateCafeProfileInput,
  type UpdateMenuItemInput,
  type VerifyPaymentInput,
  type VerifyQrInput,
} from "@workspace/shared";
import { env, type PlatformSettlementAccount } from "../../config/env.js";
import {
  defaultS3StorageService,
  type S3StorageService,
} from "../../config/s3.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InvalidStatusTransitionError,
  NotFoundError,
} from "../../errors/app-error.js";
import { verifyQrTokenSignature } from "../../utils/qr.js";
import {
  defaultCafeAdminRepository,
  type CafeAdminRepository,
  type CafeMenuItemRow,
  type CafeOrderDetailsRow,
  type CafeProfileBundle,
  type SettlementBillableOrderSummary,
} from "./cafe-admin.repository.js";

export interface CafeProfileResponse {
  id: string;
  campusId: string;
  campus: {
    id: string;
    name: string;
    shortCode: string;
    city: string;
  };
  name: string;
  slug: string;
  description: string | null;
  locationOnCampus: string | null;
  phoneNumber: string | null;
  logoKey: string | null;
  logoUrl: string | null;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  openingTime: string;
  closingTime: string;
  isAcceptingOrders: boolean;
  setupCompleted: boolean;
  maxConcurrentOrders: number;
  almostReadyLeadMinutes: number;
  commissionMode: string;
  bankAccounts: CafeBankAccountRecord[];
  setupChecklist: {
    hasProfileDetails: boolean;
    hasActiveBankAccount: boolean;
    hasMenuItem: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CafeMenuItemResponse {
  id: string;
  cafeId: string;
  categoryId: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  name: string;
  description: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  priceSantim: number;
  priceEtb: string;
  estimatedPrepMinutes: number;
  isAvailable: boolean;
  isArchived: boolean;
  averageRating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CafeOrderResponse {
  id: string;
  orderNumber: string;
  cafeId: string;
  status: OrderStatus;
  pickupMode: "ASAP" | "SCHEDULED";
  scheduledFor: Date | null;
  cookStartAt: Date | null;
  subtotalSantim: number;
  customerFeeSantim: number;
  cafeFeeSantim: number;
  platformCommissionSantim: number;
  totalSantim: number;
  totalEtb: string;
  basePrepMinutes: number;
  estimatedReadyAt: Date | null;
  pickupCode: string;
  customerNotes: string | null;
  rejectionReason: string | null;
  cancelReason: string | null;
  isCommissionBillable: boolean;
  paymentExpiresAt: Date;
  confirmedAt: Date | null;
  preparingAt: Date | null;
  almostReadyAt: Date | null;
  readyAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  customer: {
    id: string;
    name: string;
    email: string;
    phoneNumber: string | null;
  };
  items: CafeOrderDetailsRow["items"];
  paymentProofs: Array<{
    id: string;
    cafeBankAccountId: string | null;
    screenshotKey: string;
    screenshotUrl: string;
    transactionReference: string | null;
    submittedAt: Date;
    reviewDecision: string;
    reviewedAt: Date | null;
    reviewNotes: string | null;
  }>;
}

export interface CafeSettlementItemResponse {
  id: string;
  cafeId: string;
  settlementDate: string;
  billableOrderCount: number;
  totalCommissionSantim: number;
  totalCommissionEtb: string;
  customerCollectedFeeSantim: number;
  cafeAbsorbedFeeSantim: number;
  status: DailySettlementRecord["status"];
  proofScreenshotKey: string | null;
  proofScreenshotUrl: string | null;
  transactionReference: string | null;
  submittedAt: Date | null;
  verifiedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  orders: SettlementBillableOrderSummary[];
}

export interface CafeSettlementsListResponse {
  commissionMode: string;
  platformAccounts: PlatformSettlementAccount[];
  unsettledSummary: {
    billableOrderCount: number;
    totalCommissionSantim: number;
    totalCommissionEtb: string;
  };
  items: CafeSettlementItemResponse[];
}

export interface VerifyQrResponse {
  verifiedVia: "QR_TOKEN" | "PICKUP_CODE";
  order: CafeOrderResponse;
}

export interface CafeAdminService {
  getProfile: (cafeId: string) => Promise<CafeProfileResponse>;
  updateProfile: (
    cafeId: string,
    input: UpdateCafeProfileInput,
  ) => Promise<CafeProfileResponse>;
  createBankAccount: (
    cafeId: string,
    input: CreateBankAccountInput,
  ) => Promise<CafeBankAccountRecord>;
  updateBankAccount: (
    cafeId: string,
    accountId: string,
    input: UpdateBankAccountInput,
  ) => Promise<CafeBankAccountRecord>;
  deleteBankAccount: (cafeId: string, accountId: string) => Promise<void>;
  listMenu: (
    cafeId: string,
    query: CafeMenuQuery,
  ) => Promise<CafeMenuItemResponse[]>;
  createMenuItem: (
    cafeId: string,
    input: CreateMenuItemInput,
  ) => Promise<CafeMenuItemResponse>;
  updateMenuItem: (
    cafeId: string,
    menuItemId: string,
    input: UpdateMenuItemInput,
  ) => Promise<CafeMenuItemResponse>;
  listOrders: (
    cafeId: string,
    query: CafeOrdersQuery,
  ) => Promise<{ items: CafeOrderResponse[]; total: number }>;
  verifyOrderPayment: (
    cafeId: string,
    actorUserId: string,
    orderId: string,
    input: VerifyPaymentInput,
  ) => Promise<CafeOrderResponse>;
  updateOrderStatus: (
    cafeId: string,
    actorUserId: string,
    orderId: string,
    input: { status: CafeActionableOrderStatus; cancelReason?: string },
  ) => Promise<CafeOrderResponse>;
  verifyQrPickup: (
    cafeId: string,
    actorUserId: string,
    input: VerifyQrInput,
  ) => Promise<VerifyQrResponse>;
  listSettlements: (
    cafeId: string,
    query: CafeSettlementsQuery,
  ) => Promise<{ data: CafeSettlementsListResponse; total: number }>;
  submitSettlementProof: (
    cafeId: string,
    settlementId: string,
    input: SubmitSettlementProofInput,
  ) => Promise<CafeSettlementItemResponse>;
}

const QR_PICKUP_ELIGIBLE_STATUSES: readonly OrderStatus[] = [
  "PREPARING",
  "ALMOST_READY",
  "READY",
];

function computeSetupChecklist(bundle: CafeProfileBundle) {
  return {
    hasProfileDetails: Boolean(
      bundle.cafe.locationOnCampus &&
        bundle.cafe.openingTime &&
        bundle.cafe.closingTime,
    ),
    hasActiveBankAccount: bundle.activeBankAccountCount > 0,
    hasMenuItem: bundle.activeMenuItemCount > 0,
  };
}

function isSetupComplete(checklist: ReturnType<typeof computeSetupChecklist>) {
  return (
    checklist.hasProfileDetails &&
    checklist.hasActiveBankAccount &&
    checklist.hasMenuItem
  );
}

function buildStatusNotification(
  order: OrderRecord,
  toStatus: CafeActionableOrderStatus,
  cancelReason?: string,
): { userId: string; type: string; title: string; body: string } {
  switch (toStatus) {
    case "PREPARING":
      return {
        userId: order.customerId,
        type: "ORDER_PREPARING",
        title: "Order Preparing",
        body: `The kitchen started preparing order ${order.orderNumber}.`,
      };
    case "ALMOST_READY":
      return {
        userId: order.customerId,
        type: "ORDER_ALMOST_READY",
        title: "Order Almost Ready",
        body: `Your order ${order.orderNumber} is almost ready! Head over soon.`,
      };
    case "READY":
      return {
        userId: order.customerId,
        type: "ORDER_READY",
        title: "Order Ready for Pickup",
        body: `Order ${order.orderNumber} is ready! Show code ${order.pickupCode} or your QR code at the counter.`,
      };
    case "COMPLETED":
      return {
        userId: order.customerId,
        type: "ORDER_COMPLETED",
        title: "Order Completed",
        body: `Order ${order.orderNumber} has been picked up. Enjoy your meal!`,
      };
    case "CANCELLED":
      return {
        userId: order.customerId,
        type: "ORDER_CANCELLED",
        title: "Order Cancelled",
        body: `Order ${order.orderNumber} was cancelled by the cafe${cancelReason ? `: ${cancelReason}` : "."}`,
      };
  }
}

export function createCafeAdminService(deps?: {
  repo?: CafeAdminRepository;
  s3?: S3StorageService;
  qrSecret?: string;
  platformAccounts?: PlatformSettlementAccount[];
  now?: () => Date;
}): CafeAdminService {
  const repo = deps?.repo ?? defaultCafeAdminRepository;
  const s3 = deps?.s3 ?? defaultS3StorageService;
  const qrSecret = deps?.qrSecret ?? env.QR_SIGNING_SECRET;
  const platformAccounts =
    deps?.platformAccounts ?? env.PLATFORM_SETTLEMENT_ACCOUNTS_JSON;
  const getNow = deps?.now ?? (() => new Date());

  function mapProfile(bundle: CafeProfileBundle): CafeProfileResponse {
    const setupChecklist = computeSetupChecklist(bundle);
    return {
      id: bundle.cafe.id,
      campusId: bundle.cafe.campusId,
      campus: bundle.campus,
      name: bundle.cafe.name,
      slug: bundle.cafe.slug,
      description: bundle.cafe.description,
      locationOnCampus: bundle.cafe.locationOnCampus,
      phoneNumber: bundle.cafe.phoneNumber,
      logoKey: bundle.cafe.logoKey,
      logoUrl: s3.resolvePublicAssetUrl(bundle.cafe.logoKey),
      coverImageKey: bundle.cafe.coverImageKey,
      coverImageUrl: s3.resolvePublicAssetUrl(bundle.cafe.coverImageKey),
      openingTime: bundle.cafe.openingTime,
      closingTime: bundle.cafe.closingTime,
      isAcceptingOrders: bundle.cafe.isAcceptingOrders,
      setupCompleted: bundle.cafe.setupCompleted,
      maxConcurrentOrders: bundle.cafe.maxConcurrentOrders,
      almostReadyLeadMinutes: bundle.cafe.almostReadyLeadMinutes,
      commissionMode: bundle.cafe.commissionMode,
      bankAccounts: bundle.bankAccounts,
      setupChecklist,
      createdAt: bundle.cafe.createdAt,
      updatedAt: bundle.cafe.updatedAt,
    };
  }

  function mapMenuItem(row: CafeMenuItemRow): CafeMenuItemResponse {
    return {
      id: row.item.id,
      cafeId: row.item.cafeId,
      categoryId: row.item.categoryId,
      category: row.category,
      name: row.item.name,
      description: row.item.description,
      imageKey: row.item.imageKey,
      imageUrl: s3.resolvePublicAssetUrl(row.item.imageKey),
      priceSantim: row.item.priceSantim,
      priceEtb: formatEtb(row.item.priceSantim),
      estimatedPrepMinutes: row.item.estimatedPrepMinutes,
      isAvailable: row.item.isAvailable,
      isArchived: row.item.isArchived,
      averageRating: Number((row.item.averageRatingX100 / 100).toFixed(2)),
      reviewCount: row.item.reviewCount,
      createdAt: row.item.createdAt,
      updatedAt: row.item.updatedAt,
    };
  }

  async function mapOrderDetails(
    row: CafeOrderDetailsRow,
  ): Promise<CafeOrderResponse> {
    const paymentProofs = await Promise.all(
      row.paymentProofs.map(async (proof) => ({
        id: proof.id,
        cafeBankAccountId: proof.cafeBankAccountId,
        screenshotKey: proof.screenshotKey,
        screenshotUrl: await s3.createPresignedGetUrl({
          objectKey: proof.screenshotKey,
        }),
        transactionReference: proof.transactionReference,
        submittedAt: proof.submittedAt,
        reviewDecision: proof.reviewDecision,
        reviewedAt: proof.reviewedAt,
        reviewNotes: proof.reviewNotes,
      })),
    );

    const cookStartAt =
      row.order.pickupMode === "SCHEDULED" && row.order.scheduledFor
        ? new Date(
            row.order.scheduledFor.getTime() -
              row.order.basePrepMinutes * 60_000,
          )
        : null;

    return {
      id: row.order.id,
      orderNumber: row.order.orderNumber,
      cafeId: row.order.cafeId,
      status: row.order.status,
      pickupMode: row.order.pickupMode,
      scheduledFor: row.order.scheduledFor,
      cookStartAt,
      subtotalSantim: row.order.subtotalSantim,
      customerFeeSantim: row.order.customerFeeSantim,
      cafeFeeSantim: row.order.cafeFeeSantim,
      platformCommissionSantim: row.order.platformCommissionSantim,
      totalSantim: row.order.totalSantim,
      totalEtb: formatEtb(row.order.totalSantim),
      basePrepMinutes: row.order.basePrepMinutes,
      estimatedReadyAt: row.order.estimatedReadyAt,
      pickupCode: row.order.pickupCode,
      customerNotes: row.order.customerNotes,
      rejectionReason: row.order.rejectionReason,
      cancelReason: row.order.cancelReason,
      isCommissionBillable: row.order.isCommissionBillable,
      paymentExpiresAt: row.order.paymentExpiresAt,
      confirmedAt: row.order.confirmedAt,
      preparingAt: row.order.preparingAt,
      almostReadyAt: row.order.almostReadyAt,
      readyAt: row.order.readyAt,
      completedAt: row.order.completedAt,
      createdAt: row.order.createdAt,
      updatedAt: row.order.updatedAt,
      customer: row.customer,
      items: row.items,
      paymentProofs,
    };
  }

  async function mapSettlement(
    settlement: DailySettlementRecord,
    orders: SettlementBillableOrderSummary[],
  ): Promise<CafeSettlementItemResponse> {
    const proofScreenshotUrl = settlement.proofScreenshotKey
      ? await s3.createPresignedGetUrl({
          objectKey: settlement.proofScreenshotKey,
        })
      : null;

    return {
      id: settlement.id,
      cafeId: settlement.cafeId,
      settlementDate: settlement.settlementDate,
      billableOrderCount: settlement.billableOrderCount,
      totalCommissionSantim: settlement.totalCommissionSantim,
      totalCommissionEtb: formatEtb(settlement.totalCommissionSantim),
      customerCollectedFeeSantim: settlement.customerCollectedFeeSantim,
      cafeAbsorbedFeeSantim: settlement.cafeAbsorbedFeeSantim,
      status: settlement.status,
      proofScreenshotKey: settlement.proofScreenshotKey,
      proofScreenshotUrl,
      transactionReference: settlement.transactionReference,
      submittedAt: settlement.submittedAt,
      verifiedAt: settlement.verifiedAt,
      notes: settlement.notes,
      createdAt: settlement.createdAt,
      updatedAt: settlement.updatedAt,
      orders,
    };
  }

  async function syncSetupStatusIfComplete(cafeId: string): Promise<void> {
    const bundle = await repo.getCafeProfileBundle(cafeId);
    if (!bundle) {
      return;
    }
    const complete = isSetupComplete(computeSetupChecklist(bundle));
    if (complete && !bundle.cafe.setupCompleted) {
      await repo.syncCafeSetupCompleted(cafeId, true);
    }
  }

  function validateCafeAssetKey(
    key: string | null | undefined,
    purpose: "CAFE_LOGO" | "CAFE_COVER" | "MENU_ITEM",
    cafeId: string,
    fieldName: string,
  ) {
    if (!key) {
      return;
    }
    const expectedPrefix = getUploadPrefixForPurpose(purpose, cafeId);
    if (!isValidKeyForPrefix(key, expectedPrefix)) {
      throw new BadRequestError(
        `${fieldName} must be an S3 object key starting with '${expectedPrefix}'.`,
      );
    }
  }

  return {
    async getProfile(cafeId) {
      const bundle = await repo.getCafeProfileBundle(cafeId);
      if (!bundle) {
        throw new NotFoundError("Assigned cafe not found.");
      }
      return mapProfile(bundle);
    },

    async updateProfile(cafeId, input) {
      const bundle = await repo.getCafeProfileBundle(cafeId);
      if (!bundle) {
        throw new NotFoundError("Assigned cafe not found.");
      }

      const nextOpening = input.openingTime ?? bundle.cafe.openingTime;
      const nextClosing = input.closingTime ?? bundle.cafe.closingTime;
      if (parseHHmmToMinutes(nextOpening) >= parseHHmmToMinutes(nextClosing)) {
        throw new BadRequestError(
          "Closing time must be later than opening time.",
        );
      }

      validateCafeAssetKey(input.logoKey, "CAFE_LOGO", cafeId, "logoKey");
      validateCafeAssetKey(
        input.coverImageKey,
        "CAFE_COVER",
        cafeId,
        "coverImageKey",
      );

      const nextLocation =
        input.locationOnCampus !== undefined
          ? input.locationOnCampus
          : bundle.cafe.locationOnCampus;
      const nextChecklist = {
        hasProfileDetails: Boolean(nextLocation && nextOpening && nextClosing),
        hasActiveBankAccount: bundle.activeBankAccountCount > 0,
        hasMenuItem: bundle.activeMenuItemCount > 0,
      };
      const setupComplete = isSetupComplete(nextChecklist);

      if (input.isAcceptingOrders === true && !setupComplete) {
        throw new ConflictError(
          "Complete cafe campus location, opening hours, add at least 1 active bank account, and add at least 1 available menu item before accepting orders.",
        );
      }

      await repo.updateCafeProfile(cafeId, {
        ...input,
        ...(setupComplete && !bundle.cafe.setupCompleted
          ? { setupCompleted: true }
          : {}),
      });

      const updatedBundle = await repo.getCafeProfileBundle(cafeId);
      if (!updatedBundle) {
        throw new NotFoundError("Assigned cafe not found.");
      }
      return mapProfile(updatedBundle);
    },

    async createBankAccount(cafeId, input) {
      const created = await repo.createBankAccount(cafeId, input);
      await syncSetupStatusIfComplete(cafeId);
      return created;
    },

    async updateBankAccount(cafeId, accountId, input) {
      const existing = await repo.findBankAccountById(accountId);
      if (!existing) {
        throw new NotFoundError("Bank account not found.");
      }
      if (existing.cafeId !== cafeId) {
        throw new ForbiddenError(
          "You cannot modify another cafe's bank account.",
        );
      }

      if (input.isActive === false && existing.isActive) {
        const bundle = await repo.getCafeProfileBundle(cafeId);
        const otherActive = await repo.countOtherActiveBankAccounts(
          cafeId,
          accountId,
        );
        if (bundle?.cafe.isAcceptingOrders && otherActive === 0) {
          throw new ConflictError(
            "Cannot deactivate the last active bank account while the cafe is accepting orders.",
          );
        }
      }

      const updated = await repo.updateBankAccount(accountId, cafeId, input);
      if (!updated) {
        throw new NotFoundError("Bank account not found.");
      }
      await syncSetupStatusIfComplete(cafeId);
      return updated;
    },

    async deleteBankAccount(cafeId, accountId) {
      const existing = await repo.findBankAccountById(accountId);
      if (!existing) {
        throw new NotFoundError("Bank account not found.");
      }
      if (existing.cafeId !== cafeId) {
        throw new ForbiddenError(
          "You cannot delete another cafe's bank account.",
        );
      }

      if (existing.isActive) {
        const bundle = await repo.getCafeProfileBundle(cafeId);
        const otherActive = await repo.countOtherActiveBankAccounts(
          cafeId,
          accountId,
        );
        if (bundle?.cafe.isAcceptingOrders && otherActive === 0) {
          throw new ConflictError(
            "Cannot delete the last active bank account while the cafe is accepting orders.",
          );
        }
      }

      await repo.deleteBankAccount(accountId, cafeId);
    },

    async listMenu(cafeId, query) {
      const rows = await repo.listCafeMenuItems(cafeId, query);
      return rows.map(mapMenuItem);
    },

    async createMenuItem(cafeId, input) {
      const category = await repo.findCategoryById(input.categoryId);
      if (!category) {
        throw new NotFoundError("Category not found.");
      }
      if (!category.isActive) {
        throw new BadRequestError("Selected category is not active.");
      }

      validateCafeAssetKey(input.imageKey, "MENU_ITEM", cafeId, "imageKey");

      const created = await repo.createMenuItem(cafeId, input);
      await syncSetupStatusIfComplete(cafeId);
      return mapMenuItem(created);
    },

    async updateMenuItem(cafeId, menuItemId, input) {
      const existing = await repo.findMenuItemById(menuItemId);
      if (!existing) {
        throw new NotFoundError("Menu item not found.");
      }
      if (existing.cafeId !== cafeId) {
        throw new ForbiddenError(
          "You cannot modify another cafe's menu item.",
        );
      }

      if (input.categoryId) {
        const category = await repo.findCategoryById(input.categoryId);
        if (!category) {
          throw new NotFoundError("Category not found.");
        }
        if (!category.isActive) {
          throw new BadRequestError("Selected category is not active.");
        }
      }

      validateCafeAssetKey(input.imageKey, "MENU_ITEM", cafeId, "imageKey");

      const patch: UpdateMenuItemInput = {
        ...input,
        ...(input.isArchived === true ? { isAvailable: false } : {}),
      };

      const updated = await repo.updateMenuItem(menuItemId, cafeId, patch);
      if (!updated) {
        throw new NotFoundError("Menu item not found.");
      }
      await syncSetupStatusIfComplete(cafeId);
      return mapMenuItem(updated);
    },

    async listOrders(cafeId, query) {
      const { rows, total } = await repo.listCafeOrders(cafeId, query);
      const items = await Promise.all(rows.map(mapOrderDetails));
      return { items, total };
    },

    async verifyOrderPayment(cafeId, actorUserId, orderId, input) {
      const existing = await repo.findOrderById(orderId);
      if (!existing) {
        throw new NotFoundError("Order not found.");
      }
      if (existing.cafeId !== cafeId) {
        throw new ForbiddenError("You cannot verify orders for another cafe.");
      }
      if (existing.status !== "PAYMENT_SUBMITTED") {
        throw new InvalidStatusTransitionError(
          `Order payment cannot be verified while in ${existing.status} status.`,
        );
      }

      const now = getNow();

      if (input.decision === "APPROVE") {
        const bundle = await repo.getCafeProfileBundle(cafeId);
        if (!bundle) {
          throw new NotFoundError("Assigned cafe not found.");
        }

        let estimatedReadyAt: Date;
        if (existing.pickupMode === "SCHEDULED" && existing.scheduledFor) {
          estimatedReadyAt = existing.scheduledFor;
        } else {
          const activeQueue = await repo.listActiveQueueOrders(cafeId, orderId);
          const queueDelayMinutes = computeQueueDelayMinutes({
            activeQueue,
            concurrentCapacity: bundle.cafe.maxConcurrentOrders,
            now,
          });
          estimatedReadyAt = new Date(
            now.getTime() +
              (queueDelayMinutes + existing.basePrepMinutes) * 60_000,
          );
        }

        const updated = await repo.approveOrderPayment({
          orderId,
          cafeId,
          reviewerUserId: actorUserId,
          estimatedReadyAt,
          now,
        });
        if (!updated) {
          throw new InvalidStatusTransitionError(
            "Order payment was already processed.",
          );
        }
      } else {
        const updated = await repo.rejectOrderPayment({
          orderId,
          cafeId,
          reviewerUserId: actorUserId,
          rejectionReason: input.rejectionReason!,
          now,
        });
        if (!updated) {
          throw new InvalidStatusTransitionError(
            "Order payment was already processed.",
          );
        }
      }

      const details = await repo.getOrderDetails(orderId);
      if (!details) {
        throw new NotFoundError("Order not found.");
      }
      return mapOrderDetails(details);
    },

    async updateOrderStatus(cafeId, actorUserId, orderId, input) {
      const existing = await repo.findOrderById(orderId);
      if (!existing) {
        throw new NotFoundError("Order not found.");
      }
      if (existing.cafeId !== cafeId) {
        throw new ForbiddenError("You cannot update orders for another cafe.");
      }

      if (!isValidOrderTransition(existing.status, input.status, "CAFE_ADMIN")) {
        throw new InvalidStatusTransitionError(
          `Cannot transition order from ${existing.status} to ${input.status}.`,
        );
      }

      const now = getNow();
      const estimatedReadyAt =
        input.status === "PREPARING" && existing.pickupMode === "ASAP"
          ? new Date(now.getTime() + existing.basePrepMinutes * 60_000)
          : undefined;

      const updated = await repo.transitionOrderStatus({
        orderId,
        cafeId,
        fromStatuses: [existing.status],
        toStatus: input.status,
        now,
        actorUserId,
        estimatedReadyAt,
        cancelReason: input.cancelReason,
        notification: buildStatusNotification(
          existing,
          input.status,
          input.cancelReason,
        ),
      });

      if (!updated) {
        throw new InvalidStatusTransitionError(
          "Order status changed concurrently; please refresh and retry.",
        );
      }

      const details = await repo.getOrderDetails(orderId);
      if (!details) {
        throw new NotFoundError("Order not found.");
      }
      return mapOrderDetails(details);
    },

    async verifyQrPickup(cafeId, actorUserId, input) {
      let order: OrderRecord | null = null;
      let verifiedVia: "QR_TOKEN" | "PICKUP_CODE";

      if (input.qrToken) {
        if (!verifyQrTokenSignature(input.qrToken, qrSecret)) {
          throw new BadRequestError("Invalid or tampered QR token.");
        }
        verifiedVia = "QR_TOKEN";
        order = await repo.findOrderByQrToken(input.qrToken);
      } else {
        verifiedVia = "PICKUP_CODE";
        order = await repo.findOrderByPickupCode(cafeId, input.pickupCode!);
      }

      if (!order) {
        throw new NotFoundError("No matching order found for pickup.");
      }
      if (order.cafeId !== cafeId) {
        throw new ForbiddenError("This QR code belongs to a different cafe.");
      }
      if (order.status === "COMPLETED") {
        throw new InvalidStatusTransitionError(
          "This order has already been picked up and completed.",
        );
      }
      if (!QR_PICKUP_ELIGIBLE_STATUSES.includes(order.status)) {
        throw new InvalidStatusTransitionError(
          `Order cannot be picked up while in ${order.status} status.`,
        );
      }

      const now = getNow();
      const updated = await repo.transitionOrderStatus({
        orderId: order.id,
        cafeId,
        fromStatuses: [...QR_PICKUP_ELIGIBLE_STATUSES],
        toStatus: "COMPLETED",
        now,
        actorUserId,
        notification: buildStatusNotification(order, "COMPLETED"),
      });

      if (!updated) {
        throw new InvalidStatusTransitionError(
          "Order could not be completed (already picked up or status changed).",
        );
      }

      const details = await repo.getOrderDetails(order.id);
      if (!details) {
        throw new NotFoundError("Order not found.");
      }

      return {
        verifiedVia,
        order: await mapOrderDetails(details),
      };
    },

    async listSettlements(cafeId, query) {
      const bundle = await repo.getCafeProfileBundle(cafeId);
      if (!bundle) {
        throw new NotFoundError("Assigned cafe not found.");
      }

      const { rows, total, unsettledCount, unsettledCommissionSantim } =
        await repo.listCafeSettlements(cafeId, query);

      const items = await Promise.all(
        rows.map((row) => mapSettlement(row.settlement, row.orders)),
      );

      return {
        data: {
          commissionMode: bundle.cafe.commissionMode,
          platformAccounts,
          unsettledSummary: {
            billableOrderCount: unsettledCount,
            totalCommissionSantim: unsettledCommissionSantim,
            totalCommissionEtb: formatEtb(unsettledCommissionSantim),
          },
          items,
        },
        total,
      };
    },

    async submitSettlementProof(cafeId, settlementId, input) {
      const existing = await repo.findSettlementById(settlementId);
      if (!existing) {
        throw new NotFoundError("Settlement record not found.");
      }
      if (existing.cafeId !== cafeId) {
        throw new ForbiddenError(
          "You cannot submit settlement proof for another cafe.",
        );
      }

      const expectedPrefix = getUploadPrefixForPurpose(
        "SETTLEMENT_PROOF",
        settlementId,
      );
      if (!isValidKeyForPrefix(input.proofScreenshotKey, expectedPrefix)) {
        throw new BadRequestError(
          `proofScreenshotKey must be an S3 object key starting with '${expectedPrefix}'.`,
        );
      }

      if (existing.status !== "PENDING" && existing.status !== "DISPUTED") {
        throw new InvalidStatusTransitionError(
          `Settlement proof cannot be submitted while in ${existing.status} status.`,
        );
      }

      const updated = await repo.submitSettlementProof({
        settlementId,
        cafeId,
        input,
        now: getNow(),
      });

      if (!updated) {
        throw new InvalidStatusTransitionError(
          "Settlement status changed concurrently; please refresh and retry.",
        );
      }

      const { rows } = await repo.listCafeSettlements(cafeId, {
        page: 1,
        limit: 1,
        status: updated.status,
      });
      const matched = rows.find((r) => r.settlement.id === updated.id);
      return mapSettlement(updated, matched?.orders ?? []);
    },
  };
}

export const cafeAdminService = createCafeAdminService();
