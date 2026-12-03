import {
  MIME_TYPE_TO_EXT,
  PLATFORM_COMMISSION_SANTIM,
  TIMEZONE_ADDIS_ABABA,
  type AllowedUploadMimeType,
  type CommissionMode,
  type OrderStatus,
  type PickupMode,
  type UploadPurpose,
  type UserRole,
} from "./constants.js";

export interface CommissionSplit {
  customerFeeSantim: number;
  cafeFeeSantim: number;
  platformCommissionSantim: number;
  totalSantim: number;
}

/**
 * Computes the 5.00 ETB (500 santim) commission split for a given subtotal and cafe mode.
 */
export function calculateCommissionSplit(
  subtotalSantim: number,
  mode: CommissionMode,
): CommissionSplit {
  if (!Number.isInteger(subtotalSantim) || subtotalSantim < 0) {
    throw new RangeError("subtotalSantim must be a non-negative integer.");
  }

  let customerFeeSantim = 0;
  let cafeFeeSantim = 0;

  switch (mode) {
    case "CUSTOMER_PAYS":
      customerFeeSantim = PLATFORM_COMMISSION_SANTIM;
      cafeFeeSantim = 0;
      break;
    case "SPLIT":
      customerFeeSantim = PLATFORM_COMMISSION_SANTIM / 2;
      cafeFeeSantim = PLATFORM_COMMISSION_SANTIM / 2;
      break;
    case "CAFE_ABSORBS":
      customerFeeSantim = 0;
      cafeFeeSantim = PLATFORM_COMMISSION_SANTIM;
      break;
  }

  return {
    customerFeeSantim,
    cafeFeeSantim,
    platformCommissionSantim: PLATFORM_COMMISSION_SANTIM,
    totalSantim: subtotalSantim + customerFeeSantim,
  };
}

/**
 * Formats an integer santim amount into a display string (e.g. `12500` -> `"125.00 ETB"`).
 */
export function formatEtb(santim: number): string {
  const etb = santim / 100;
  return `${etb.toFixed(2)} ETB`;
}

export interface EtaItemInput {
  estimatedPrepMinutes: number;
  quantity: number;
}

export interface ActiveQueueOrderInput {
  status: OrderStatus;
  pickupMode: PickupMode;
  basePrepMinutes: number;
  estimatedReadyAt: Date | null;
  scheduledFor: Date | null;
}

export interface OrderEtaResult {
  basePrepMinutes: number;
  queueDelayMinutes: number;
  estimatedReadyAt: Date;
  cookStartAt: Date;
}

/**
 * Computes parallel base preparation time with a capped batch factor for large orders.
 */
export function computeBasePrepMinutes(items: EtaItemInput[]): number {
  if (items.length === 0) {
    return 0;
  }

  let maxPrep = 0;
  let totalQty = 0;

  for (const item of items) {
    if (item.estimatedPrepMinutes > maxPrep) {
      maxPrep = item.estimatedPrepMinutes;
    }
    totalQty += item.quantity;
  }

  const batchFactor = Math.min(15, 2 * Math.max(0, totalQty - 2));
  return Math.max(1, maxPrep + batchFactor);
}

/**
 * Computes active kitchen queue delay in minutes based on remaining prep work and concurrency.
 */
export function computeQueueDelayMinutes(params: {
  activeQueue: ActiveQueueOrderInput[];
  concurrentCapacity: number;
  now?: Date;
}): number {
  const now = params.now ?? new Date();
  const capacity = Math.max(1, params.concurrentCapacity);
  let totalRemainingMinutes = 0;

  for (const order of params.activeQueue) {
    if (
      order.status !== "CONFIRMED" &&
      order.status !== "PREPARING" &&
      order.status !== "ALMOST_READY"
    ) {
      continue;
    }

    if (order.pickupMode === "SCHEDULED" && order.scheduledFor) {
      const cookStartMs =
        order.scheduledFor.getTime() - order.basePrepMinutes * 60_000;
      if (cookStartMs > now.getTime()) {
        continue;
      }
    }

    if (
      (order.status === "PREPARING" || order.status === "ALMOST_READY") &&
      order.estimatedReadyAt
    ) {
      const remainingMs = order.estimatedReadyAt.getTime() - now.getTime();
      totalRemainingMinutes += Math.max(1, Math.ceil(remainingMs / 60_000));
    } else {
      totalRemainingMinutes += Math.max(1, order.basePrepMinutes);
    }
  }

  return Math.ceil(totalRemainingMinutes / capacity);
}

/**
 * Deterministically computes order ETA for ASAP or SCHEDULED pickup modes.
 */
export function calculateOrderEta(params: {
  items: EtaItemInput[];
  activeQueue: ActiveQueueOrderInput[];
  concurrentCapacity: number;
  now?: Date;
  scheduledFor?: Date | null;
}): OrderEtaResult {
  const now = params.now ?? new Date();
  const basePrepMinutes = computeBasePrepMinutes(params.items);
  const queueDelayMinutes = computeQueueDelayMinutes({
    activeQueue: params.activeQueue,
    concurrentCapacity: params.concurrentCapacity,
    now,
  });

  if (params.scheduledFor) {
    const cookStartAt = new Date(
      params.scheduledFor.getTime() - basePrepMinutes * 60_000,
    );
    return {
      basePrepMinutes,
      queueDelayMinutes: 0,
      estimatedReadyAt: new Date(params.scheduledFor.getTime()),
      cookStartAt,
    };
  }

  const estimatedReadyAt = new Date(
    now.getTime() + (queueDelayMinutes + basePrepMinutes) * 60_000,
  );
  const cookStartAt = new Date(now.getTime() + queueDelayMinutes * 60_000);

  return {
    basePrepMinutes,
    queueDelayMinutes,
    estimatedReadyAt,
    cookStartAt,
  };
}

const CUSTOMER_TRANSITIONS: Partial<Record<OrderStatus, readonly OrderStatus[]>> = {
  AWAITING_PAYMENT: ["PAYMENT_SUBMITTED", "CANCELLED"],
  PAYMENT_SUBMITTED: ["CANCELLED"],
};

const CAFE_ADMIN_TRANSITIONS: Partial<Record<OrderStatus, readonly OrderStatus[]>> = {
  PAYMENT_SUBMITTED: ["CONFIRMED", "REJECTED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["ALMOST_READY", "READY", "COMPLETED", "CANCELLED"],
  ALMOST_READY: ["READY", "COMPLETED"],
  READY: ["COMPLETED"],
};

/**
 * Enforces the order status state machine per actor role.
 */
export function isValidOrderTransition(
  from: OrderStatus,
  to: OrderStatus,
  actorRole: UserRole,
): boolean {
  if (from === to) {
    return false;
  }

  if (actorRole === "CUSTOMER") {
    return CUSTOMER_TRANSITIONS[from]?.includes(to) ?? false;
  }

  if (actorRole === "CAFE_ADMIN") {
    return CAFE_ADMIN_TRANSITIONS[from]?.includes(to) ?? false;
  }

  if (actorRole === "SUPER_ADMIN") {
    return from !== "COMPLETED";
  }

  return false;
}

const addisAbabaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE_ADDIS_ABABA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Formats a Date as `YYYY-MM-DD` in `Africa/Addis_Ababa` (UTC+3).
 */
export function getAddisAbabaDateString(date: Date = new Date()): string {
  return addisAbabaDateFormatter.format(date);
}

/**
 * Returns true if the string is a safe relative S3 object key (no URLs, leading slashes, or traversal).
 */
export function isSafeS3Key(key: string): boolean {
  if (key.length === 0 || key.length > 512) {
    return false;
  }
  if (key.startsWith("/") || key.includes("\\")) {
    return false;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(key)) {
    return false;
  }
  if (/\s/.test(key)) {
    return false;
  }
  const segments = key.split("/");
  return segments.every(
    (segment) => segment.length > 0 && segment !== "." && segment !== "..",
  );
}

/**
 * Verifies an S3 object key is safe and starts with the authorized prefix.
 */
export function isValidKeyForPrefix(key: string, expectedPrefix: string): boolean {
  return isSafeS3Key(key) && key.startsWith(expectedPrefix);
}

/**
 * Returns the canonical prefix for an upload purpose and entity ID.
 */
export function getUploadPrefixForPurpose(
  purpose: UploadPurpose,
  entityId: string,
): string {
  switch (purpose) {
    case "CAFE_LOGO":
    case "CAFE_COVER":
      return `public/cafes/${entityId}/`;
    case "MENU_ITEM":
      return `public/menu/${entityId}/`;
    case "PAYMENT_PROOF":
      return `private/payment-proofs/${entityId}/`;
    case "SETTLEMENT_PROOF":
      return `private/settlement-proofs/${entityId}/`;
  }
}

/**
 * Builds a canonical S3 object key for a given upload purpose, entity ID, and MIME type.
 */
export function buildS3ObjectKey(params: {
  purpose: UploadPurpose;
  entityId: string;
  contentType: AllowedUploadMimeType;
  objectId: string;
}): string {
  const prefix = getUploadPrefixForPurpose(params.purpose, params.entityId);
  const ext = MIME_TYPE_TO_EXT[params.contentType];
  return `${prefix}${params.objectId}.${ext}`;
}

export function isPublicUploadPurpose(purpose: UploadPurpose): boolean {
  return (
    purpose === "CAFE_LOGO" ||
    purpose === "CAFE_COVER" ||
    purpose === "MENU_ITEM"
  );
}

/**
 * Parses `HH:mm` into minutes since midnight.
 */
export function parseHHmmToMinutes(hhmm: string): number {
  const [hoursStr, minutesStr] = hhmm.split(":");
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  return hours * 60 + minutes;
}
