# Database Schema Overview (PostgreSQL + Drizzle ORM)

## 1. Conventions

- **Engine:** PostgreSQL 16 (Docker locally; managed Postgres in production).
- **ORM:** Drizzle ORM (`packages/db`) with `drizzle-kit` migrations.
- **Primary Keys:** UUIDv7 / `uuid().defaultRandom().primaryKey()` (using `text` or `uuid` consistently with Better Auth's user IDs).
- **Timestamps:** `timestamp("...", { withTimezone: true })` stored in UTC; business-day boundaries (like `daily_settlements.settlement_date`) formatted explicitly in `Africa/Addis_Ababa` (`UTC+3`).
- **Money:** Stored as `integer` in **santim** (`1 ETB = 100 santim`; e.g., `5.00 ETB` = `500`, `2.50 ETB` = `250`, `145.00 ETB` = `14500`).

---

## 2. Entity Relationship Diagram

```text
campuses
  ├──► customer_profiles ──► users (Better Auth, role='CUSTOMER')
  └──► cafes ◄────────────── users (Better Auth, role='CAFE_ADMIN', cafeId)
         ├──► cafe_bank_accounts
         ├──► menu_items ──► categories
         ├──► daily_settlements
         └──► orders ◄────── users (customerId)
                ├──► order_items ──► menu_items
                ├──► payment_proofs
                ├──► reviews ──► menu_items
                └──► (linked to daily_settlements via settlementId)

users
  ├──► notifications
  └──► push_subscriptions
```

---

## 3. Core Query & Index Priorities

1. **Public Food Listing & Comparison (`/` & `/compare`):**
   - Query active `menu_items` joined with `cafes` (open/active) and `categories`.
   - Indexed on `(is_available, is_archived, category_id)` and `(cafe_id, is_available)` + trigram/GIN or `ILIKE` search on `menu_items.name`.
   - Denormalized `average_rating_x100` (or `numeric(3,2)`) and `review_count` on `menu_items` prevent expensive `AVG()` aggregations across reviews on every page load.
2. **Cafe Live Order & Queue Board (`/cafe`):**
   - Indexed on `orders (cafe_id, status, created_at)` and `orders (cafe_id, pickup_mode, scheduled_for)`.
3. **QR & Pickup Code Lookup:**
   - Unique index on `orders (qr_token)` and `(cafe_id, pickup_code)` (active orders).
4. **Nightly Commission Settlement Cron:**
   - Partial/composite index on `orders (cafe_id, is_commission_billable, settlement_id, confirmed_at)` for instant 10:00 PM EAT aggregation.
5. **Verified Reviews Enforcement:**
   - Unique index on `reviews (order_id, menu_item_id)` so one order item gets at most one review.
