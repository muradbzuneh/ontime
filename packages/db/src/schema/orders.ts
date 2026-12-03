import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.js";
import { cafeBankAccounts, cafes, commissionModeEnum } from "./cafes.js";
import { menuItems } from "./menu.js";

export const orderStatusEnum = pgEnum("order_status", [
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "CONFIRMED",
  "PREPARING",
  "ALMOST_READY",
  "READY",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
]);

export const pickupModeEnum = pgEnum("pickup_mode", ["ASAP", "SCHEDULED"]);

export const paymentReviewDecisionEnum = pgEnum("payment_review_decision", [
  "PENDING",
  "APPROVED",
  "REJECTED",
]);

export const settlementStatusEnum = pgEnum("settlement_status", [
  "PENDING",
  "PROOF_SUBMITTED",
  "SETTLED",
  "DISPUTED",
]);

export type OrderStatusDb = (typeof orderStatusEnum.enumValues)[number];
export type PickupModeDb = (typeof pickupModeEnum.enumValues)[number];
export type PaymentReviewDecisionDb =
  (typeof paymentReviewDecisionEnum.enumValues)[number];
export type SettlementStatusDb =
  (typeof settlementStatusEnum.enumValues)[number];

export const dailySettlements = pgTable(
  "daily_settlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cafeId: uuid("cafe_id")
      .notNull()
      .references(() => cafes.id),
    settlementDate: text("settlement_date").notNull(),
    billableOrderCount: integer("billable_order_count").notNull(),
    totalCommissionSantim: integer("total_commission_santim").notNull(),
    customerCollectedFeeSantim: integer(
      "customer_collected_fee_santim",
    ).notNull(),
    cafeAbsorbedFeeSantim: integer("cafe_absorbed_fee_santim").notNull(),
    status: settlementStatusEnum("status").default("PENDING").notNull(),
    proofScreenshotKey: text("proof_screenshot_key"),
    transactionReference: text("transaction_reference"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifiedByUserId: text("verified_by_user_id").references(() => users.id),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("daily_settlements_cafe_date_uidx").on(
      table.cafeId,
      table.settlementDate,
    ),
    index("daily_settlements_cafe_status_idx").on(table.cafeId, table.status),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    customerId: text("customer_id")
      .notNull()
      .references(() => users.id),
    cafeId: uuid("cafe_id")
      .notNull()
      .references(() => cafes.id),
    status: orderStatusEnum("status").default("AWAITING_PAYMENT").notNull(),
    pickupMode: pickupModeEnum("pickup_mode").notNull(),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    subtotalSantim: integer("subtotal_santim").notNull(),
    commissionModeSnapshot: commissionModeEnum(
      "commission_mode_snapshot",
    ).notNull(),
    customerFeeSantim: integer("customer_fee_santim").notNull(),
    cafeFeeSantim: integer("cafe_fee_santim").notNull(),
    platformCommissionSantim: integer("platform_commission_santim").notNull(),
    totalSantim: integer("total_santim").notNull(),
    basePrepMinutes: integer("base_prep_minutes").notNull(),
    estimatedReadyAt: timestamp("estimated_ready_at", { withTimezone: true }),
    pickupCode: text("pickup_code").notNull(),
    qrToken: text("qr_token").notNull().unique(),
    customerNotes: text("customer_notes"),
    rejectionReason: text("rejection_reason"),
    cancelReason: text("cancel_reason"),
    isCommissionBillable: boolean("is_commission_billable")
      .default(false)
      .notNull(),
    settlementId: uuid("settlement_id").references(() => dailySettlements.id),
    paymentExpiresAt: timestamp("payment_expires_at", {
      withTimezone: true,
    }).notNull(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    preparingAt: timestamp("preparing_at", { withTimezone: true }),
    almostReadyAt: timestamp("almost_ready_at", { withTimezone: true }),
    readyAt: timestamp("ready_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    completedByUserId: text("completed_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("orders_cafe_status_created_idx").on(
      table.cafeId,
      table.status,
      table.createdAt,
    ),
    index("orders_cafe_pickup_scheduled_idx").on(
      table.cafeId,
      table.pickupMode,
      table.scheduledFor,
    ),
    index("orders_cafe_pickup_code_idx").on(table.cafeId, table.pickupCode),
    index("orders_settlement_billable_idx").on(
      table.cafeId,
      table.isCommissionBillable,
      table.settlementId,
      table.confirmedAt,
    ),
    index("orders_customer_created_idx").on(table.customerId, table.createdAt),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    menuItemId: uuid("menu_item_id")
      .notNull()
      .references(() => menuItems.id),
    itemNameSnapshot: text("item_name_snapshot").notNull(),
    unitPriceSantimSnapshot: integer("unit_price_santim_snapshot").notNull(),
    prepMinutesSnapshot: integer("prep_minutes_snapshot").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalSantim: integer("line_total_santim").notNull(),
  },
  (table) => [index("order_items_order_id_idx").on(table.orderId)],
);

export const paymentProofs = pgTable(
  "payment_proofs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    cafeBankAccountId: uuid("cafe_bank_account_id").references(
      () => cafeBankAccounts.id,
      { onDelete: "set null" },
    ),
    screenshotKey: text("screenshot_key").notNull(),
    transactionReference: text("transaction_reference"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    reviewedByUserId: text("reviewed_by_user_id").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewDecision: paymentReviewDecisionEnum("review_decision")
      .default("PENDING")
      .notNull(),
    reviewNotes: text("review_notes"),
  },
  (table) => [index("payment_proofs_order_id_idx").on(table.orderId)],
);

export type DailySettlementRecord = typeof dailySettlements.$inferSelect;
export type NewDailySettlementRecord = typeof dailySettlements.$inferInsert;
export type OrderRecord = typeof orders.$inferSelect;
export type NewOrderRecord = typeof orders.$inferInsert;
export type OrderItemRecord = typeof orderItems.$inferSelect;
export type NewOrderItemRecord = typeof orderItems.$inferInsert;
export type PaymentProofRecord = typeof paymentProofs.$inferSelect;
export type NewPaymentProofRecord = typeof paymentProofs.$inferInsert;
