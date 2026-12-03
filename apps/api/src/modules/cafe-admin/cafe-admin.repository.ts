import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  ne,
  or,
  sql,
  type CafeBankAccountRecord,
  type CafeRecord,
  type CategoryRecord,
  type DailySettlementRecord,
  type MenuItemRecord,
  type OrderItemRecord,
  type OrderRecord,
  type PaymentProofRecord,
  type SQL,
} from "@workspace/db";
import type {
  CafeMenuQuery,
  CafeOrdersQuery,
  CafeSettlementsQuery,
  CreateBankAccountInput,
  CreateMenuItemInput,
  OrderStatus,
  SubmitSettlementProofInput,
  UpdateBankAccountInput,
  UpdateCafeProfileInput,
  UpdateMenuItemInput,
} from "@workspace/shared";
import { db, schema } from "../../config/db.js";

export interface CafeProfileBundle {
  cafe: CafeRecord;
  campus: {
    id: string;
    name: string;
    shortCode: string;
    city: string;
  };
  bankAccounts: CafeBankAccountRecord[];
  activeBankAccountCount: number;
  activeMenuItemCount: number;
}

export interface CafeMenuItemRow {
  item: MenuItemRecord;
  category: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface CafeOrderCustomerSummary {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
}

export interface CafeOrderDetailsRow {
  order: OrderRecord;
  customer: CafeOrderCustomerSummary;
  items: OrderItemRecord[];
  paymentProofs: PaymentProofRecord[];
}

export interface SettlementBillableOrderSummary {
  id: string;
  orderNumber: string;
  confirmedAt: Date | null;
  subtotalSantim: number;
  customerFeeSantim: number;
  cafeFeeSantim: number;
  platformCommissionSantim: number;
}

export interface SettlementDetailsRow {
  settlement: DailySettlementRecord;
  orders: SettlementBillableOrderSummary[];
}

export interface CafeAdminRepository {
  getCafeProfileBundle: (cafeId: string) => Promise<CafeProfileBundle | null>;
  updateCafeProfile: (
    cafeId: string,
    patch: Partial<UpdateCafeProfileInput> & { setupCompleted?: boolean },
  ) => Promise<CafeRecord | null>;
  syncCafeSetupCompleted: (
    cafeId: string,
    setupCompleted: boolean,
  ) => Promise<void>;

  createBankAccount: (
    cafeId: string,
    input: CreateBankAccountInput,
  ) => Promise<CafeBankAccountRecord>;
  findBankAccountById: (id: string) => Promise<CafeBankAccountRecord | null>;
  countOtherActiveBankAccounts: (
    cafeId: string,
    excludeId: string,
  ) => Promise<number>;
  updateBankAccount: (
    id: string,
    cafeId: string,
    patch: UpdateBankAccountInput,
  ) => Promise<CafeBankAccountRecord | null>;
  deleteBankAccount: (id: string, cafeId: string) => Promise<boolean>;

  findCategoryById: (id: string) => Promise<CategoryRecord | null>;
  listCafeMenuItems: (
    cafeId: string,
    query: CafeMenuQuery,
  ) => Promise<CafeMenuItemRow[]>;
  findMenuItemById: (id: string) => Promise<MenuItemRecord | null>;
  createMenuItem: (
    cafeId: string,
    input: CreateMenuItemInput,
  ) => Promise<CafeMenuItemRow>;
  updateMenuItem: (
    id: string,
    cafeId: string,
    patch: UpdateMenuItemInput,
  ) => Promise<CafeMenuItemRow | null>;

  listCafeOrders: (
    cafeId: string,
    query: CafeOrdersQuery,
  ) => Promise<{ rows: CafeOrderDetailsRow[]; total: number }>;
  findOrderById: (id: string) => Promise<OrderRecord | null>;
  findOrderByQrToken: (qrToken: string) => Promise<OrderRecord | null>;
  findOrderByPickupCode: (
    cafeId: string,
    pickupCode: string,
  ) => Promise<OrderRecord | null>;
  getOrderDetails: (orderId: string) => Promise<CafeOrderDetailsRow | null>;
  listActiveQueueOrders: (
    cafeId: string,
    excludeOrderId?: string,
  ) => Promise<OrderRecord[]>;

  approveOrderPayment: (params: {
    orderId: string;
    cafeId: string;
    reviewerUserId: string;
    estimatedReadyAt: Date;
    now: Date;
  }) => Promise<OrderRecord | null>;

  rejectOrderPayment: (params: {
    orderId: string;
    cafeId: string;
    reviewerUserId: string;
    rejectionReason: string;
    now: Date;
  }) => Promise<OrderRecord | null>;

  transitionOrderStatus: (params: {
    orderId: string;
    cafeId: string;
    fromStatuses: OrderStatus[];
    toStatus: OrderStatus;
    now: Date;
    actorUserId: string;
    estimatedReadyAt?: Date;
    cancelReason?: string;
    notification: {
      userId: string;
      type: string;
      title: string;
      body: string;
    };
  }) => Promise<OrderRecord | null>;

  listCafeSettlements: (
    cafeId: string,
    query: CafeSettlementsQuery,
  ) => Promise<{
    rows: SettlementDetailsRow[];
    total: number;
    unsettledCount: number;
    unsettledCommissionSantim: number;
  }>;
  findSettlementById: (id: string) => Promise<DailySettlementRecord | null>;
  submitSettlementProof: (params: {
    settlementId: string;
    cafeId: string;
    input: SubmitSettlementProofInput;
    now: Date;
  }) => Promise<DailySettlementRecord | null>;
}

function getEatDayBounds(dateStr: string): { start: Date; end: Date } {
  return {
    start: new Date(`${dateStr}T00:00:00.000+03:00`),
    end: new Date(`${dateStr}T23:59:59.999+03:00`),
  };
}

export const defaultCafeAdminRepository: CafeAdminRepository = {
  async getCafeProfileBundle(cafeId) {
    const [cafeRow] = await db
      .select({
        cafe: schema.cafes,
        campus: {
          id: schema.campuses.id,
          name: schema.campuses.name,
          shortCode: schema.campuses.shortCode,
          city: schema.campuses.city,
        },
      })
      .from(schema.cafes)
      .innerJoin(schema.campuses, eq(schema.cafes.campusId, schema.campuses.id))
      .where(eq(schema.cafes.id, cafeId))
      .limit(1);

    if (!cafeRow) {
      return null;
    }

    const [bankAccounts, menuCountResult] = await Promise.all([
      db
        .select()
        .from(schema.cafeBankAccounts)
        .where(eq(schema.cafeBankAccounts.cafeId, cafeId))
        .orderBy(
          asc(schema.cafeBankAccounts.displayOrder),
          asc(schema.cafeBankAccounts.createdAt),
        ),
      db
        .select({ value: count() })
        .from(schema.menuItems)
        .where(
          and(
            eq(schema.menuItems.cafeId, cafeId),
            eq(schema.menuItems.isArchived, false),
            eq(schema.menuItems.isAvailable, true),
          ),
        ),
    ]);

    const activeBankAccountCount = bankAccounts.filter((b) => b.isActive).length;
    const activeMenuItemCount = Number(menuCountResult[0]?.value ?? 0);

    return {
      cafe: cafeRow.cafe,
      campus: cafeRow.campus,
      bankAccounts,
      activeBankAccountCount,
      activeMenuItemCount,
    };
  },

  async updateCafeProfile(cafeId, patch) {
    const [updated] = await db
      .update(schema.cafes)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(eq(schema.cafes.id, cafeId))
      .returning();

    return updated ?? null;
  },

  async syncCafeSetupCompleted(cafeId, setupCompleted) {
    await db
      .update(schema.cafes)
      .set({ setupCompleted, updatedAt: new Date() })
      .where(eq(schema.cafes.id, cafeId));
  },

  async createBankAccount(cafeId, input) {
    const [created] = await db
      .insert(schema.cafeBankAccounts)
      .values({
        cafeId,
        providerName: input.providerName,
        accountHolderName: input.accountHolderName,
        accountNumberOrPhone: input.accountNumberOrPhone,
        instructions: input.instructions ?? null,
        isActive: input.isActive,
        displayOrder: input.displayOrder,
      })
      .returning();

    return created!;
  },

  async findBankAccountById(id) {
    const [account] = await db
      .select()
      .from(schema.cafeBankAccounts)
      .where(eq(schema.cafeBankAccounts.id, id))
      .limit(1);

    return account ?? null;
  },

  async countOtherActiveBankAccounts(cafeId, excludeId) {
    const [res] = await db
      .select({ value: count() })
      .from(schema.cafeBankAccounts)
      .where(
        and(
          eq(schema.cafeBankAccounts.cafeId, cafeId),
          eq(schema.cafeBankAccounts.isActive, true),
          ne(schema.cafeBankAccounts.id, excludeId),
        ),
      );

    return Number(res?.value ?? 0);
  },

  async updateBankAccount(id, cafeId, patch) {
    const [updated] = await db
      .update(schema.cafeBankAccounts)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.cafeBankAccounts.id, id),
          eq(schema.cafeBankAccounts.cafeId, cafeId),
        ),
      )
      .returning();

    return updated ?? null;
  },

  async deleteBankAccount(id, cafeId) {
    const deleted = await db
      .delete(schema.cafeBankAccounts)
      .where(
        and(
          eq(schema.cafeBankAccounts.id, id),
          eq(schema.cafeBankAccounts.cafeId, cafeId),
        ),
      )
      .returning({ id: schema.cafeBankAccounts.id });

    return deleted.length > 0;
  },

  async findCategoryById(id) {
    const [category] = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.id, id))
      .limit(1);

    return category ?? null;
  },

  async listCafeMenuItems(cafeId, query) {
    const conditions: SQL[] = [eq(schema.menuItems.cafeId, cafeId)];

    if (query.categoryId) {
      conditions.push(eq(schema.menuItems.categoryId, query.categoryId));
    }
    if (query.isAvailable !== undefined) {
      conditions.push(
        eq(schema.menuItems.isAvailable, query.isAvailable === "true"),
      );
    }
    if (query.isArchived !== undefined) {
      conditions.push(
        eq(schema.menuItems.isArchived, query.isArchived === "true"),
      );
    }
    if (query.q && query.q.length > 0) {
      const pattern = `%${query.q}%`;
      const searchCond = or(
        ilike(schema.menuItems.name, pattern),
        ilike(schema.menuItems.description, pattern),
      );
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    const rows = await db
      .select({
        item: schema.menuItems,
        category: {
          id: schema.categories.id,
          name: schema.categories.name,
          slug: schema.categories.slug,
        },
      })
      .from(schema.menuItems)
      .innerJoin(
        schema.categories,
        eq(schema.menuItems.categoryId, schema.categories.id),
      )
      .where(and(...conditions))
      .orderBy(
        asc(schema.menuItems.isArchived),
        desc(schema.menuItems.createdAt),
      );

    return rows;
  },

  async findMenuItemById(id) {
    const [item] = await db
      .select()
      .from(schema.menuItems)
      .where(eq(schema.menuItems.id, id))
      .limit(1);

    return item ?? null;
  },

  async createMenuItem(cafeId, input) {
    const [inserted] = await db
      .insert(schema.menuItems)
      .values({
        cafeId,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description ?? null,
        imageKey: input.imageKey ?? null,
        priceSantim: input.priceSantim,
        estimatedPrepMinutes: input.estimatedPrepMinutes,
        isAvailable: input.isAvailable,
      })
      .returning();

    const [row] = await db
      .select({
        item: schema.menuItems,
        category: {
          id: schema.categories.id,
          name: schema.categories.name,
          slug: schema.categories.slug,
        },
      })
      .from(schema.menuItems)
      .innerJoin(
        schema.categories,
        eq(schema.menuItems.categoryId, schema.categories.id),
      )
      .where(eq(schema.menuItems.id, inserted!.id))
      .limit(1);

    return row!;
  },

  async updateMenuItem(id, cafeId, patch) {
    const [updated] = await db
      .update(schema.menuItems)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(
        and(eq(schema.menuItems.id, id), eq(schema.menuItems.cafeId, cafeId)),
      )
      .returning();

    if (!updated) {
      return null;
    }

    const [row] = await db
      .select({
        item: schema.menuItems,
        category: {
          id: schema.categories.id,
          name: schema.categories.name,
          slug: schema.categories.slug,
        },
      })
      .from(schema.menuItems)
      .innerJoin(
        schema.categories,
        eq(schema.menuItems.categoryId, schema.categories.id),
      )
      .where(eq(schema.menuItems.id, updated.id))
      .limit(1);

    return row ?? null;
  },

  async listCafeOrders(cafeId, query) {
    const conditions: SQL[] = [eq(schema.orders.cafeId, cafeId)];

    if (query.status) {
      conditions.push(eq(schema.orders.status, query.status));
    }
    if (query.pickupMode) {
      conditions.push(eq(schema.orders.pickupMode, query.pickupMode));
    }
    if (query.date) {
      const { start, end } = getEatDayBounds(query.date);
      conditions.push(gte(schema.orders.createdAt, start));
      conditions.push(lte(schema.orders.createdAt, end));
    }

    const whereClause = and(...conditions);
    const offset = (query.page - 1) * query.limit;

    const [countResult, orderRows] = await Promise.all([
      db.select({ value: count() }).from(schema.orders).where(whereClause),
      db
        .select({
          order: schema.orders,
          customer: {
            id: schema.users.id,
            name: schema.users.name,
            email: schema.users.email,
            phoneNumber: schema.customerProfiles.phoneNumber,
          },
        })
        .from(schema.orders)
        .innerJoin(schema.users, eq(schema.orders.customerId, schema.users.id))
        .leftJoin(
          schema.customerProfiles,
          eq(schema.users.id, schema.customerProfiles.userId),
        )
        .where(whereClause)
        .orderBy(desc(schema.orders.createdAt))
        .limit(query.limit)
        .offset(offset),
    ]);

    const total = Number(countResult[0]?.value ?? 0);
    if (orderRows.length === 0) {
      return { rows: [], total };
    }

    const orderIds = orderRows.map((row) => row.order.id);
    const [itemsList, proofsList] = await Promise.all([
      db
        .select()
        .from(schema.orderItems)
        .where(inArray(schema.orderItems.orderId, orderIds)),
      db
        .select()
        .from(schema.paymentProofs)
        .where(inArray(schema.paymentProofs.orderId, orderIds))
        .orderBy(desc(schema.paymentProofs.submittedAt)),
    ]);

    const itemsByOrder = new Map<string, OrderItemRecord[]>();
    for (const item of itemsList) {
      const existing = itemsByOrder.get(item.orderId) ?? [];
      existing.push(item);
      itemsByOrder.set(item.orderId, existing);
    }

    const proofsByOrder = new Map<string, PaymentProofRecord[]>();
    for (const proof of proofsList) {
      const existing = proofsByOrder.get(proof.orderId) ?? [];
      existing.push(proof);
      proofsByOrder.set(proof.orderId, existing);
    }

    const rows: CafeOrderDetailsRow[] = orderRows.map((row) => ({
      order: row.order,
      customer: {
        id: row.customer.id,
        name: row.customer.name,
        email: row.customer.email,
        phoneNumber: row.customer.phoneNumber ?? null,
      },
      items: itemsByOrder.get(row.order.id) ?? [],
      paymentProofs: proofsByOrder.get(row.order.id) ?? [],
    }));

    return { rows, total };
  },

  async findOrderById(id) {
    const [order] = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, id))
      .limit(1);

    return order ?? null;
  },

  async findOrderByQrToken(qrToken) {
    const [order] = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.qrToken, qrToken))
      .limit(1);

    return order ?? null;
  },

  async findOrderByPickupCode(cafeId, pickupCode) {
    const [order] = await db
      .select()
      .from(schema.orders)
      .where(
        and(
          eq(schema.orders.cafeId, cafeId),
          eq(schema.orders.pickupCode, pickupCode),
        ),
      )
      .orderBy(desc(schema.orders.createdAt))
      .limit(1);

    return order ?? null;
  },

  async getOrderDetails(orderId) {
    const [orderRow] = await db
      .select({
        order: schema.orders,
        customer: {
          id: schema.users.id,
          name: schema.users.name,
          email: schema.users.email,
          phoneNumber: schema.customerProfiles.phoneNumber,
        },
      })
      .from(schema.orders)
      .innerJoin(schema.users, eq(schema.orders.customerId, schema.users.id))
      .leftJoin(
        schema.customerProfiles,
        eq(schema.users.id, schema.customerProfiles.userId),
      )
      .where(eq(schema.orders.id, orderId))
      .limit(1);

    if (!orderRow) {
      return null;
    }

    const [items, paymentProofs] = await Promise.all([
      db
        .select()
        .from(schema.orderItems)
        .where(eq(schema.orderItems.orderId, orderId)),
      db
        .select()
        .from(schema.paymentProofs)
        .where(eq(schema.paymentProofs.orderId, orderId))
        .orderBy(desc(schema.paymentProofs.submittedAt)),
    ]);

    return {
      order: orderRow.order,
      customer: {
        id: orderRow.customer.id,
        name: orderRow.customer.name,
        email: orderRow.customer.email,
        phoneNumber: orderRow.customer.phoneNumber ?? null,
      },
      items,
      paymentProofs,
    };
  },

  async listActiveQueueOrders(cafeId, excludeOrderId) {
    const conditions: SQL[] = [
      eq(schema.orders.cafeId, cafeId),
      inArray(schema.orders.status, ["CONFIRMED", "PREPARING", "ALMOST_READY"]),
    ];

    if (excludeOrderId) {
      conditions.push(ne(schema.orders.id, excludeOrderId));
    }

    return db
      .select()
      .from(schema.orders)
      .where(and(...conditions));
  },

  async approveOrderPayment({
    orderId,
    cafeId,
    reviewerUserId,
    estimatedReadyAt,
    now,
  }) {
    return db.transaction(async (tx) => {
      const [updatedOrder] = await tx
        .update(schema.orders)
        .set({
          status: "CONFIRMED",
          isCommissionBillable: true,
          confirmedAt: now,
          estimatedReadyAt,
          updatedAt: now,
        })
        .where(
          and(
            eq(schema.orders.id, orderId),
            eq(schema.orders.cafeId, cafeId),
            eq(schema.orders.status, "PAYMENT_SUBMITTED"),
          ),
        )
        .returning();

      if (!updatedOrder) {
        return null;
      }

      await tx
        .update(schema.paymentProofs)
        .set({
          reviewDecision: "APPROVED",
          reviewedByUserId: reviewerUserId,
          reviewedAt: now,
        })
        .where(
          and(
            eq(schema.paymentProofs.orderId, orderId),
            eq(schema.paymentProofs.reviewDecision, "PENDING"),
          ),
        );

      await tx.insert(schema.notifications).values({
        userId: updatedOrder.customerId,
        type: "ORDER_CONFIRMED",
        title: "Payment Confirmed",
        body: `Your payment for order ${updatedOrder.orderNumber} was confirmed.`,
        entityType: "ORDER",
        entityId: updatedOrder.id,
      });

      return updatedOrder;
    });
  },

  async rejectOrderPayment({
    orderId,
    cafeId,
    reviewerUserId,
    rejectionReason,
    now,
  }) {
    return db.transaction(async (tx) => {
      const [updatedOrder] = await tx
        .update(schema.orders)
        .set({
          status: "REJECTED",
          isCommissionBillable: false,
          rejectionReason,
          updatedAt: now,
        })
        .where(
          and(
            eq(schema.orders.id, orderId),
            eq(schema.orders.cafeId, cafeId),
            eq(schema.orders.status, "PAYMENT_SUBMITTED"),
          ),
        )
        .returning();

      if (!updatedOrder) {
        return null;
      }

      await tx
        .update(schema.paymentProofs)
        .set({
          reviewDecision: "REJECTED",
          reviewedByUserId: reviewerUserId,
          reviewedAt: now,
          reviewNotes: rejectionReason,
        })
        .where(
          and(
            eq(schema.paymentProofs.orderId, orderId),
            eq(schema.paymentProofs.reviewDecision, "PENDING"),
          ),
        );

      await tx.insert(schema.notifications).values({
        userId: updatedOrder.customerId,
        type: "PAYMENT_REJECTED",
        title: "Payment Rejected",
        body: `Payment for order ${updatedOrder.orderNumber} was rejected: ${rejectionReason}`,
        entityType: "ORDER",
        entityId: updatedOrder.id,
      });

      return updatedOrder;
    });
  },

  async transitionOrderStatus({
    orderId,
    cafeId,
    fromStatuses,
    toStatus,
    now,
    actorUserId,
    estimatedReadyAt,
    cancelReason,
    notification,
  }) {
    return db.transaction(async (tx) => {
      const statusTimestamps: Partial<typeof schema.orders.$inferInsert> = {
        status: toStatus,
        updatedAt: now,
      };

      if (toStatus === "PREPARING") {
        statusTimestamps.preparingAt = now;
        if (estimatedReadyAt) {
          statusTimestamps.estimatedReadyAt = estimatedReadyAt;
        }
      } else if (toStatus === "ALMOST_READY") {
        statusTimestamps.almostReadyAt = now;
      } else if (toStatus === "READY") {
        statusTimestamps.readyAt = now;
      } else if (toStatus === "COMPLETED") {
        statusTimestamps.completedAt = now;
        statusTimestamps.completedByUserId = actorUserId;
      } else if (toStatus === "CANCELLED") {
        statusTimestamps.cancelReason = cancelReason ?? null;
      }

      const [updatedOrder] = await tx
        .update(schema.orders)
        .set(statusTimestamps)
        .where(
          and(
            eq(schema.orders.id, orderId),
            eq(schema.orders.cafeId, cafeId),
            inArray(schema.orders.status, fromStatuses),
          ),
        )
        .returning();

      if (!updatedOrder) {
        return null;
      }

      await tx.insert(schema.notifications).values({
        userId: notification.userId,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        entityType: "ORDER",
        entityId: updatedOrder.id,
      });

      return updatedOrder;
    });
  },

  async listCafeSettlements(cafeId, query) {
    const conditions: SQL[] = [eq(schema.dailySettlements.cafeId, cafeId)];
    if (query.status) {
      conditions.push(eq(schema.dailySettlements.status, query.status));
    }

    const whereClause = and(...conditions);
    const offset = (query.page - 1) * query.limit;

    const [countResult, settlementRows, unsettledAgg] = await Promise.all([
      db
        .select({ value: count() })
        .from(schema.dailySettlements)
        .where(whereClause),
      db
        .select()
        .from(schema.dailySettlements)
        .where(whereClause)
        .orderBy(desc(schema.dailySettlements.settlementDate))
        .limit(query.limit)
        .offset(offset),
      db
        .select({
          orderCount: count(),
          totalCommissionSantim: sql<number>`coalesce(sum(${schema.orders.platformCommissionSantim}), 0)`,
        })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.cafeId, cafeId),
            eq(schema.orders.isCommissionBillable, true),
            isNull(schema.orders.settlementId),
          ),
        ),
    ]);

    const total = Number(countResult[0]?.value ?? 0);
    const unsettledCount = Number(unsettledAgg[0]?.orderCount ?? 0);
    const unsettledCommissionSantim = Number(
      unsettledAgg[0]?.totalCommissionSantim ?? 0,
    );

    if (settlementRows.length === 0) {
      return {
        rows: [],
        total,
        unsettledCount,
        unsettledCommissionSantim,
      };
    }

    const settlementIds = settlementRows.map((s) => s.id);
    const settlementOrders = await db
      .select({
        settlementId: schema.orders.settlementId,
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        confirmedAt: schema.orders.confirmedAt,
        subtotalSantim: schema.orders.subtotalSantim,
        customerFeeSantim: schema.orders.customerFeeSantim,
        cafeFeeSantim: schema.orders.cafeFeeSantim,
        platformCommissionSantim: schema.orders.platformCommissionSantim,
      })
      .from(schema.orders)
      .where(inArray(schema.orders.settlementId, settlementIds))
      .orderBy(asc(schema.orders.confirmedAt));

    const ordersBySettlement = new Map<string, SettlementBillableOrderSummary[]>();
    for (const order of settlementOrders) {
      if (!order.settlementId) {
        continue;
      }
      const existing = ordersBySettlement.get(order.settlementId) ?? [];
      existing.push({
        id: order.id,
        orderNumber: order.orderNumber,
        confirmedAt: order.confirmedAt,
        subtotalSantim: order.subtotalSantim,
        customerFeeSantim: order.customerFeeSantim,
        cafeFeeSantim: order.cafeFeeSantim,
        platformCommissionSantim: order.platformCommissionSantim,
      });
      ordersBySettlement.set(order.settlementId, existing);
    }

    const rows: SettlementDetailsRow[] = settlementRows.map((settlement) => ({
      settlement,
      orders: ordersBySettlement.get(settlement.id) ?? [],
    }));

    return {
      rows,
      total,
      unsettledCount,
      unsettledCommissionSantim,
    };
  },

  async findSettlementById(id) {
    const [settlement] = await db
      .select()
      .from(schema.dailySettlements)
      .where(eq(schema.dailySettlements.id, id))
      .limit(1);

    return settlement ?? null;
  },

  async submitSettlementProof({ settlementId, cafeId, input, now }) {
    const [updated] = await db
      .update(schema.dailySettlements)
      .set({
        status: "PROOF_SUBMITTED",
        proofScreenshotKey: input.proofScreenshotKey,
        transactionReference: input.transactionReference ?? null,
        notes: input.notes ?? null,
        submittedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.dailySettlements.id, settlementId),
          eq(schema.dailySettlements.cafeId, cafeId),
          inArray(schema.dailySettlements.status, ["PENDING", "DISPUTED"]),
        ),
      )
      .returning();

    return updated ?? null;
  },
};
