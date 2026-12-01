# Business Rules — ontime.et

## 1. Commission & Settlement Accounting (5.00 ETB / Order)

Because customers transfer **100% of the checkout total directly to the cafe's bank account**, the cafe physically receives any customer-facing fee alongside the food price, and then remits the **5.00 ETB platform commission** to `ontime.et` at night.

### 1.1 The 3 Per-Cafe Commission Modes
Configured per cafe by `SUPER_ADMIN` (`cafes.commissionMode`):

| Mode | Customer Fee Added at Checkout | Cafe Absorbed Share | Total Customer Pays | Cafe Owes `ontime.et` Nightly |
| --- | --- | --- | --- | --- |
| `CUSTOMER_PAYS` | `+5.00 ETB` | `0.00 ETB` | `subtotal + 5.00 ETB` | `5.00 ETB` per order |
| `SPLIT` | `+2.50 ETB` | `2.50 ETB` | `subtotal + 2.50 ETB` | `5.00 ETB` per order |
| `CAFE_ABSORBS` | `0.00 ETB` | `5.00 ETB` | `subtotal` | `5.00 ETB` per order |

- **Snapshot Integrity:** When an order is created, the active `commissionMode`, `customerFeeSantim`, `cafeFeeSantim`, and `platformCommissionSantim` (`500` santim = `5.00 ETB`) are **snapshotted on the `orders` row** so later mode changes never retroactively alter historical orders or settlements.

### 1.2 When an Order Becomes Commission-Billable
- `orders.isCommissionBillable` starts as `false`.
- It flips to `true` **atomically** when Cafe Admin confirms payment (`PAYMENT_SUBMITTED` -> `CONFIRMED`).
- Orders that expire in `AWAITING_PAYMENT`, are `REJECTED` during payment verification, or are `CANCELLED` before confirmation remain `isCommissionBillable = false` (`0 ETB` commission).
- If a confirmed order is later cancelled by Cafe Admin due to an operational fault (e.g., unexpected ingredient stock-out after payment), the settlement ledger logs whether it was refunded; for MVP, confirmed orders that enter preparation count unless voided by `SUPER_ADMIN`.

### 1.3 Nightly 10:00 PM EAT Settlement Cron
- Schedule: **`0 22 * * *` in timezone `Africa/Addis_Ababa` (UTC+3)**.
- Cutoff logic: Finds all orders for a cafe where `isCommissionBillable = true` AND `settlementId IS NULL` AND `confirmedAt <= cutoffTimestamp`.
  - Using `settlementId IS NULL` instead of a fragile date-equality filter ensures **no order is ever missed or double-counted**, even if an order was confirmed at 10:05 PM after the previous night's run (it simply rolls into the next night's statement!).
- Inside a single Postgres transaction per cafe:
  1. Creates a `daily_settlements` row (`settlementDate` = YYYY-MM-DD in EAT, `orderCount`, `totalAmountSantim = orderCount * 500`, `status = 'PENDING'`).
  2. Updates matched `orders` with `settlementId = newSettlement.id`.
  3. Sends a notification to the Cafe Admin with the nightly statement summary.

---

## 2. Single-Cafe Cart & Order Rules

1. One order = **one cafe**. Mixing items from multiple cafes in one checkout is forbidden (both in the frontend cart and enforced by `apps/api` during `POST /api/orders`).
2. All item prices, names, and prep times are read **from PostgreSQL at order creation** and snapshotted onto `order_items`. Client-submitted prices or totals are never trusted.
3. Unavailable menu items (`isAvailable = false` or `isArchived = true`) or closed cafes (`isAcceptingOrders = false`) cannot be checked out; the backend returns `409 Conflict` with specific item IDs so the UI prompts the customer to update their cart.

---

## 3. Pickup Timing & Queue ETA Formula

### 3.1 Pickup Modes
- **`ASAP`**: Order enters the active kitchen queue immediately upon `CONFIRMED`.
- **`SCHEDULED`**: Customer chooses a `scheduledFor` timestamp (today, in EAT) at least `basePrepMinutes + 10` minutes in the future and within the cafe's operating hours.
  - Scheduled orders do **not** inflate the immediate ASAP queue wait until their cooking window begins (`cookStartAt = scheduledFor - basePrepMinutes`).
  - The Cafe Dashboard shows a dedicated **"Upcoming Scheduled Orders"** timeline with a `"Start Cooking By"` countdown.

### 3.2 Deterministic Queue & ETA Engine (Shared in `packages/shared`)
Inputs for an ASAP order at cafe `C`:
- `itemPrepMinutes = max(item.estimatedPrepMinutes for item in orderItems)` (parallel prep of items in one order, plus a small batch factor `+ 2 * max(0, totalItemQty - 2)` capped sensibly).
- `activeQueueOrders` = count (or total remaining prep minutes) of orders at cafe `C` in `CONFIRMED` or `PREPARING` where `pickupMode = 'ASAP'` (or `SCHEDULED` orders already within their `cookStartAt` window), ordered ahead of the current order.
- `concurrentCapacity` = `cafe.maxConcurrentOrders` (default `3`, configurable by Cafe Admin).
- `queueDelayMinutes`:
  - Sum remaining minutes of active orders ahead (`max(1, estimatedReadyAt - now)` for `PREPARING`, or `basePrepMinutes` for `CONFIRMED`), divided by `concurrentCapacity`.
- `estimatedReadyAt = now + queueDelayMinutes + itemPrepMinutes`.
- **Public Listing Wait Hint:** On `/`, each food item shows `~{item.estimatedPrepMinutes + currentCafeQueueDelay} min` (live queue delay + item prep time) so customers see realistic wait times *before* ordering!

---

## 4. Order Status State Machine

Allowed transitions enforced by `apps/api`:

```text
AWAITING_PAYMENT  ──(customer submits proof)──►  PAYMENT_SUBMITTED
AWAITING_PAYMENT  ──(customer cancels / timeout)► CANCELLED

PAYMENT_SUBMITTED ──(cafe confirms payment)─────► CONFIRMED  [sets isCommissionBillable = true]
PAYMENT_SUBMITTED ──(cafe rejects proof)────────► REJECTED

CONFIRMED         ──(cafe starts cooking)───────► PREPARING
CONFIRMED         ──(customer cancels*)─────────► CANCELLED  (*allowed before PREPARING if configured; policy below)

PREPARING         ──(admin or ETA threshold)────► ALMOST_READY
PREPARING         ──(food finished early)───────► READY
ALMOST_READY      ──(food finished)─────────────► READY

READY             ──(QR scanned or marked served)► COMPLETED
```

- **Cancellation Policy:** Customers can freely cancel while `AWAITING_PAYMENT` or `PAYMENT_SUBMITTED`. Once `CONFIRMED`, cancellation requires contacting the cafe (or Cafe Admin cancels/refunds directly), keeping payment accounting clean.
- **Auto-Expiry:** Orders stuck in `AWAITING_PAYMENT` for more than **15 minutes** without payment proof are automatically transitioned to `CANCELLED` (`cancelReason = 'PAYMENT_TIMEOUT'`) by a lightweight periodic sweep job.

---

## 5. Notifications & "Almost Ready" Trigger

- **Almost Ready Threshold:** Configurable per cafe (`almostReadyLeadMinutes`, default `5` minutes).
- **Automatic + Manual:**
  - When a `PREPARING` order's `estimatedReadyAt - now <= almostReadyLeadMinutes`, a background check (every 60s) transitions it to `ALMOST_READY` (if not already `READY`) and triggers Socket.IO + Web Push + persisted notification.
  - Cafe Admin can also manually click **"Almost Ready (5 min)"** at any time to trigger it early or accurately if cooking finishes faster/slower than estimated.

---

## 6. Verified Food Reviews

- A customer may submit **one review per `(orderId, menuItemId)`** (or update their review) **only when** `order.customerId === user.id` AND `order.status === 'COMPLETED'` AND `menuItemId` was part of `order_items`.
- Submitting/updating a review recalculates `menu_items.averageRating` and `menu_items.reviewCount` inside the same DB transaction for fast public listing & comparison queries.
