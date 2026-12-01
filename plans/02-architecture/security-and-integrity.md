# Security & Data Integrity — ontime.et

## 1. Financial & Order Integrity

1. **Zero Client-Side Price/Fee Trust:**
   - `POST /api/v1/orders` accepts only `{ cafeId, pickupMode, scheduledFor?, notes?, items: [{ menuItemId, quantity }] }`.
   - Backend fetches `menuItems` and `cafes` from PostgreSQL inside a transaction, rejects unavailable/archived items or items from another cafe, computes `subtotalSantim`, applies the cafe's `commissionMode` (`500`, `250`, or `0` santim customer fee), and persists immutable snapshots on `orders` and `order_items`.
2. **Integer Money Representation (`Santim`):**
   - Store all ETB values as integer **santim** (`1 ETB = 100 santim`, e.g., `5.00 ETB = 500`, `2.50 ETB = 250`) to eliminate floating-point rounding drift across splits and nightly totals.
3. **Atomic Confirmation & Commission Flagging:**
   - Confirming payment uses conditional `UPDATE orders SET status = 'CONFIRMED', is_commission_billable = true, confirmed_at = NOW() WHERE id = $1 AND cafe_id = $2 AND status = 'PAYMENT_SUBMITTED'` so double-clicks cannot confirm twice or corrupt ETA/settlements.
4. **Idempotent Nightly Settlement:**
   - `daily_settlements` has a `UNIQUE (cafe_id, settlement_date)` constraint, and each billed order links via `orders.settlement_id`. Re-running the 10:00 PM cron job never double-charges a cafe.

---

## 2. QR Code Verification Security

- **Why not plain `orderId` in QR?** A plain integer or sequential order number could be guessed.
- **QR Payload Design:**
  - Each order gets a random `pickupCode` (6 uppercase alphanumeric characters, e.g., `K7M9P2`) and a random/HMAC-signed `qrToken` (e.g., `ord_<uuid>.<hmac_sha256_prefix>`).
  - `POST /api/v1/cafe/orders/verify-qr` checks:
    1. HMAC signature validity (`timingSafeEqual`) + token lookup in `orders`.
    2. `order.cafeId === req.user.cafeId` (a Cafe Admin cannot scan another cafe's QR!).
    3. `order.status` is `READY` (or `ALMOST_READY` / `PREPARING` if cafe confirms early handover — configurable, rejects `AWAITING_PAYMENT`, `REJECTED`, `CANCELLED`, or already `COMPLETED`).
  - Once verified, transitions atomically to `COMPLETED` with `completedAt = NOW()` and `completedByUserId = req.user.id` so a QR screenshot cannot be reused twice!

---

## 3. Authentication, Authorization & Tenant Isolation

- **Role Guard:** Every route explicitly declares allowed roles (`CUSTOMER`, `CAFE_ADMIN`, `SUPER_ADMIN`).
- **Tenant Scoping:** Every Cafe Admin query includes `WHERE cafe_id = req.user.cafeId`.
- **Privilege Escalation Prevention:** `role`, `cafeId`, and `onboardingCompleted` are `input: false` in Better Auth and omitted from all public profile update Zod schemas.
- **Rate Limiting:** Express `express-rate-limit` on `/api/auth/*` (OTP request & login brute-force protection), `/api/v1/uploads/presign`, and `/api/v1/orders`.
- **Private Proof Images:** Payment and settlement screenshots are never placed under `public/` in S3/MinIO; they require authorized presigned `GET` URLs generated on demand.
- **Strict CORS & Helmet:** `helmet()` headers, strict `CORS_ORIGINS` allowlist, no stack traces returned in production error responses.
