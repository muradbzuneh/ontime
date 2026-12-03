import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.js";

export const userTypeEnum = pgEnum("user_type", ["STUDENT", "TEACHER"]);
export type UserTypeDb = (typeof userTypeEnum.enumValues)[number];

export const campuses = pgTable("campuses", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  shortCode: text("short_code").notNull().unique(),
  city: text("city").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const customerProfiles = pgTable(
  "customer_profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    userType: userTypeEnum("user_type").notNull(),
    phoneNumber: text("phone_number").notNull(),
    campusId: uuid("campus_id")
      .notNull()
      .references(() => campuses.id),
    department: text("department"),
    universityIdNumber: text("university_id_number"),
    referralSource: text("referral_source"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("customer_profiles_campus_id_idx").on(table.campusId)],
);

export type CampusRecord = typeof campuses.$inferSelect;
export type NewCampusRecord = typeof campuses.$inferInsert;
export type CustomerProfileRecord = typeof customerProfiles.$inferSelect;
export type NewCustomerProfileRecord = typeof customerProfiles.$inferInsert;
