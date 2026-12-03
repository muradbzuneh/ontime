import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { campuses } from "./customers.js";

export const commissionModeEnum = pgEnum("commission_mode", [
  "CUSTOMER_PAYS",
  "SPLIT",
  "CAFE_ABSORBS",
]);

export type CommissionModeDb = (typeof commissionModeEnum.enumValues)[number];

export const cafes = pgTable(
  "cafes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campusId: uuid("campus_id")
      .notNull()
      .references(() => campuses.id),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    locationOnCampus: text("location_on_campus"),
    phoneNumber: text("phone_number"),
    logoKey: text("logo_key"),
    coverImageKey: text("cover_image_key"),
    openingTime: text("opening_time").default("07:00").notNull(),
    closingTime: text("closing_time").default("20:00").notNull(),
    isAcceptingOrders: boolean("is_accepting_orders").default(false).notNull(),
    setupCompleted: boolean("setup_completed").default(false).notNull(),
    maxConcurrentOrders: integer("max_concurrent_orders").default(3).notNull(),
    almostReadyLeadMinutes: integer("almost_ready_lead_minutes")
      .default(5)
      .notNull(),
    commissionMode: commissionModeEnum("commission_mode")
      .default("CUSTOMER_PAYS")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("cafes_campus_id_idx").on(table.campusId)],
);

export const cafeBankAccounts = pgTable(
  "cafe_bank_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cafeId: uuid("cafe_id")
      .notNull()
      .references(() => cafes.id, { onDelete: "cascade" }),
    providerName: text("provider_name").notNull(),
    accountHolderName: text("account_holder_name").notNull(),
    accountNumberOrPhone: text("account_number_or_phone").notNull(),
    instructions: text("instructions"),
    isActive: boolean("is_active").default(true).notNull(),
    displayOrder: integer("display_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("cafe_bank_accounts_cafe_id_idx").on(table.cafeId)],
);

export type CafeRecord = typeof cafes.$inferSelect;
export type NewCafeRecord = typeof cafes.$inferInsert;
export type CafeBankAccountRecord = typeof cafeBankAccounts.$inferSelect;
export type NewCafeBankAccountRecord = typeof cafeBankAccounts.$inferInsert;
