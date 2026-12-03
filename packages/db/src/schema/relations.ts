import { relations } from "drizzle-orm";
import { accounts, sessions, users } from "./auth.js";
import { cafeBankAccounts, cafes } from "./cafes.js";
import { campuses, customerProfiles } from "./customers.js";
import { notifications, pushSubscriptions, reviews } from "./engagement.js";
import { categories, menuItems } from "./menu.js";
import {
  dailySettlements,
  orderItems,
  orders,
  paymentProofs,
} from "./orders.js";

export const campusesRelations = relations(campuses, ({ many }) => ({
  cafes: many(cafes),
  customerProfiles: many(customerProfiles),
}));

export const customerProfilesRelations = relations(
  customerProfiles,
  ({ one }) => ({
    user: one(users, {
      fields: [customerProfiles.userId],
      references: [users.id],
    }),
    campus: one(campuses, {
      fields: [customerProfiles.campusId],
      references: [campuses.id],
    }),
  }),
);

export const cafesRelations = relations(cafes, ({ one, many }) => ({
  campus: one(campuses, {
    fields: [cafes.campusId],
    references: [campuses.id],
  }),
  bankAccounts: many(cafeBankAccounts),
  menuItems: many(menuItems),
  orders: many(orders),
  dailySettlements: many(dailySettlements),
  reviews: many(reviews),
}));

export const cafeBankAccountsRelations = relations(
  cafeBankAccounts,
  ({ one, many }) => ({
    cafe: one(cafes, {
      fields: [cafeBankAccounts.cafeId],
      references: [cafes.id],
    }),
    paymentProofs: many(paymentProofs),
  }),
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  menuItems: many(menuItems),
}));

export const menuItemsRelations = relations(menuItems, ({ one, many }) => ({
  cafe: one(cafes, {
    fields: [menuItems.cafeId],
    references: [cafes.id],
  }),
  category: one(categories, {
    fields: [menuItems.categoryId],
    references: [categories.id],
  }),
  orderItems: many(orderItems),
  reviews: many(reviews),
}));

export const dailySettlementsRelations = relations(
  dailySettlements,
  ({ one, many }) => ({
    cafe: one(cafes, {
      fields: [dailySettlements.cafeId],
      references: [cafes.id],
    }),
    verifiedByUser: one(users, {
      fields: [dailySettlements.verifiedByUserId],
      references: [users.id],
    }),
    orders: many(orders),
  }),
);

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(users, {
    fields: [orders.customerId],
    references: [users.id],
    relationName: "customerOrders",
  }),
  completedByUser: one(users, {
    fields: [orders.completedByUserId],
    references: [users.id],
    relationName: "completedOrders",
  }),
  cafe: one(cafes, {
    fields: [orders.cafeId],
    references: [cafes.id],
  }),
  settlement: one(dailySettlements, {
    fields: [orders.settlementId],
    references: [dailySettlements.id],
  }),
  items: many(orderItems),
  paymentProofs: many(paymentProofs),
  reviews: many(reviews),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  menuItem: one(menuItems, {
    fields: [orderItems.menuItemId],
    references: [menuItems.id],
  }),
}));

export const paymentProofsRelations = relations(paymentProofs, ({ one }) => ({
  order: one(orders, {
    fields: [paymentProofs.orderId],
    references: [orders.id],
  }),
  cafeBankAccount: one(cafeBankAccounts, {
    fields: [paymentProofs.cafeBankAccountId],
    references: [cafeBankAccounts.id],
  }),
  reviewedByUser: one(users, {
    fields: [paymentProofs.reviewedByUserId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  order: one(orders, {
    fields: [reviews.orderId],
    references: [orders.id],
  }),
  menuItem: one(menuItems, {
    fields: [reviews.menuItemId],
    references: [menuItems.id],
  }),
  cafe: one(cafes, {
    fields: [reviews.cafeId],
    references: [cafes.id],
  }),
  customer: one(users, {
    fields: [reviews.customerId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const pushSubscriptionsRelations = relations(
  pushSubscriptions,
  ({ one }) => ({
    user: one(users, {
      fields: [pushSubscriptions.userId],
      references: [users.id],
    }),
  }),
);

export const extendedUsersRelations = relations(users, ({ one, many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
  customerProfile: one(customerProfiles, {
    fields: [users.id],
    references: [customerProfiles.userId],
  }),
  cafe: one(cafes, {
    fields: [users.cafeId],
    references: [cafes.id],
  }),
  notifications: many(notifications),
  pushSubscriptions: many(pushSubscriptions),
}));
