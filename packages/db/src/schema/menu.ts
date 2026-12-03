import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { cafes } from "./cafes.js";

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  iconName: text("icon_name"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const menuItems = pgTable(
  "menu_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cafeId: uuid("cafe_id")
      .notNull()
      .references(() => cafes.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    name: text("name").notNull(),
    description: text("description"),
    imageKey: text("image_key"),
    priceSantim: integer("price_santim").notNull(),
    estimatedPrepMinutes: integer("estimated_prep_minutes").notNull(),
    isAvailable: boolean("is_available").default(true).notNull(),
    isArchived: boolean("is_archived").default(false).notNull(),
    averageRatingX100: integer("average_rating_x100").default(0).notNull(),
    reviewCount: integer("review_count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("menu_items_available_archived_category_idx").on(
      table.isAvailable,
      table.isArchived,
      table.categoryId,
    ),
    index("menu_items_cafe_available_idx").on(table.cafeId, table.isAvailable),
  ],
);

export type CategoryRecord = typeof categories.$inferSelect;
export type NewCategoryRecord = typeof categories.$inferInsert;
export type MenuItemRecord = typeof menuItems.$inferSelect;
export type NewMenuItemRecord = typeof menuItems.$inferInsert;
