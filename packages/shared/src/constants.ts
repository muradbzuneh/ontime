export const PLATFORM_COMMISSION_SANTIM = 500;
export const TIMEZONE_ADDIS_ABABA = "Africa/Addis_Ababa";

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const PRESIGN_EXPIRY_SECONDS = 300; // 5 minutes
export const PAYMENT_EXPIRY_MINUTES = 15;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedUploadMimeType = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

export const MIME_TYPE_TO_EXT: Record<AllowedUploadMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const USER_ROLES = ["CUSTOMER", "CAFE_ADMIN", "SUPER_ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_TYPES = ["STUDENT", "TEACHER"] as const;
export type UserType = (typeof USER_TYPES)[number];

export const COMMISSION_MODES = [
  "CUSTOMER_PAYS",
  "SPLIT",
  "CAFE_ABSORBS",
] as const;
export type CommissionMode = (typeof COMMISSION_MODES)[number];

export const PICKUP_MODES = ["ASAP", "SCHEDULED"] as const;
export type PickupMode = (typeof PICKUP_MODES)[number];

export const ORDER_STATUSES = [
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "CONFIRMED",
  "PREPARING",
  "ALMOST_READY",
  "READY",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CAFE_ACTIONABLE_ORDER_STATUSES = [
  "PREPARING",
  "ALMOST_READY",
  "READY",
  "COMPLETED",
  "CANCELLED",
] as const;
export type CafeActionableOrderStatus =
  (typeof CAFE_ACTIONABLE_ORDER_STATUSES)[number];

export const PAYMENT_REVIEW_DECISIONS = [
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;
export type PaymentReviewDecision = (typeof PAYMENT_REVIEW_DECISIONS)[number];

export const SETTLEMENT_STATUSES = [
  "PENDING",
  "PROOF_SUBMITTED",
  "SETTLED",
  "DISPUTED",
] as const;
export type SettlementStatus = (typeof SETTLEMENT_STATUSES)[number];

export const UPLOAD_PURPOSES = [
  "CAFE_LOGO",
  "CAFE_COVER",
  "MENU_ITEM",
  "PAYMENT_PROOF",
  "SETTLEMENT_PROOF",
] as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];
