# Storage, Realtime & Scheduled Jobs — ontime.et

## 1. S3-Compatible Object Storage (MinIO Local / R2 or S3 Prod)

All uploaded media (food photos, cafe logos/covers, customer payment proof screenshots, and cafe nightly settlement proofs) are stored in an **S3-compatible bucket** via `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`.

### 1.1 Bucket Key Structure & Access Policy
- `public/cafes/{cafeId}/{uuid}.{ext}` — Cafe logos & cover banners (publicly readable)
- `public/menu/{cafeId}/{uuid}.{ext}` — Food item photos (publicly readable)
- `private/payment-proofs/{orderId}/{uuid}.{ext}` — Customer bank transfer screenshots (private; served only to the owning customer, assigned Cafe Admin, and Super Admin via short-lived presigned `GET` URLs!)
- `private/settlement-proofs/{settlementId}/{uuid}.{ext}` — Cafe nightly commission transfer screenshots (private; served via short-lived presigned `GET` URLs to assigned Cafe Admin and Super Admin)

### 1.2 Upload Flow (Presigned PUT URL)
1. Client requests `POST /api/v1/uploads/presign` with `{ purpose, contentType, sizeBytes, entityId }`.
2. Express validates:
   - Role & ownership (`MENU_ITEM` -> `CAFE_ADMIN`; `PAYMENT_PROOF` -> owning `CUSTOMER`; `SETTLEMENT_PROOF` -> `CAFE_ADMIN`).
   - Allowed MIME types (`image/jpeg`, `image/png`, `image/webp`) and max file size (`5 MB`).
3. Express generates a 5-minute presigned `PUT` URL + canonical `objectKey` and returns `{ uploadUrl, objectKey, publicUrl? }`.
4. Browser uploads directly to MinIO (`localhost:9000`) or R2/S3 without buffering image bytes through Express.
5. Client submits the `objectKey` when creating/updating the menu item or payment proof; backend verifies the key prefix matches the authorized purpose/entity.

> **Docker CORS Note:** Local MinIO bucket config and `S3_PUBLIC_URL` are documented in [Docker & Env](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/06-infrastructure/docker-and-env.md).

---

## 2. Real-Time Updates (Socket.IO) & Web Push

### 2.1 Socket.IO Room Topology
On connection, Socket.IO authenticates the Better Auth session cookie (or bearer token) via `auth.api.getSession({ headers })` and joins isolated rooms:
- `user:{userId}` — Receives personal order status updates, ETA recalculations, payment confirmation/rejection, and notifications.
- `cafe:{cafeId}` — Joined only when `user.role === 'CAFE_ADMIN'` and `user.cafeId === cafeId`; receives `order:new_payment_submitted`, `order:updated`, `order:cancelled`.

### 2.2 Events Catalogue
- Server -> Customer (`user:{userId}`):
  - `order:status_changed` (`{ orderId, status, estimatedReadyAt, queuePosition }`)
  - `order:almost_ready` (`{ orderId, pickupCode, minutesRemaining }`)
  - `notification:new` (persisted notification payload)
- Server -> Cafe (`cafe:{cafeId}`):
  - `cafe:payment_submitted` (`{ orderId, orderNumber, totalSantim, pickupMode }`)
  - `cafe:order_updated` (`{ orderId, status }`)
  - `cafe:settlement_generated` (`{ settlementId, settlementDate, totalAmountSantim }`)

### 2.3 Web Push Notifications (`web-push`)
- Why Web Push in addition to Socket.IO? Students & teachers often lock their phone or switch tabs after ordering; Web Push wakes the browser to deliver the **"Almost Ready (5 min)"** and **"Order Ready"** alerts!
- Stored in `push_subscriptions` table (`endpoint`, `p256dh`, `auth`, `userId`).
- Graceful fallback: If the user declines browser push permissions, notifications remain persisted in `notifications` and delivered via Socket.IO whenever the app is open.

---

## 3. Background Cron & Sweep Jobs (`Africa/Addis_Ababa`)

All scheduled jobs run inside `apps/api` using `croner` (supports explicit IANA timezone `Africa/Addis_Ababa`, `UTC+3`) with Postgres advisory locks or idempotent unique keys so multiple instances never duplicate work:

| Job | Schedule | Purpose |
| --- | --- | --- |
| **Nightly Commission Settlement** | `0 22 * * *` (`Africa/Addis_Ababa`) | Aggregates all un-settled `isCommissionBillable = true` orders per cafe into `daily_settlements` (`orderCount * 500` santim) and notifies each Cafe Admin. |
| **Almost-Ready Sweeper** | `*/1 * * * *` (every 60s) | Finds `PREPARING` orders where `estimatedReadyAt - now <= cafe.almostReadyLeadMinutes`, transitions to `ALMOST_READY`, and fires Socket.IO + Web Push alert. |
| **Unpaid Order Expiry** | `*/1 * * * *` (every 60s) | Cancels `AWAITING_PAYMENT` orders older than 15 minutes (`cancelReason = 'PAYMENT_TIMEOUT'`) to keep active dashboards clean. |
| **Scheduled Order Reminder** | `*/5 * * * *` (every 5 min) | Notifies Cafe Admin when a `SCHEDULED` confirmed order reaches its `cookStartAt` window (`scheduledFor - basePrepMinutes`). |
