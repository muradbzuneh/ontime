# Implementation Roadmap — ontime.et

Ordered into clear, testable phases so backend contracts, DB integrity, and frontend workflows stay aligned.

---

## Phase 1: Monorepo, Database & Docker Foundation
- [ ] Verify `docker compose up -d` starts PostgreSQL 16 and MinIO cleanly.
- [ ] Create `packages/shared`: enums, constants (`PLATFORM_COMMISSION_SANTIM = 500`), Zod schemas, `calculateCommissionSplit`, `calculateOrderEta`, `formatEtb`.
- [ ] Create `packages/db`: Drizzle config, all schema tables (`auth`, `customers`, `cafes`, `menu`, `orders`, `engagement`), SQL migrations, and `seed.ts` (1 initial campus, DB categories, 1 Super Admin, optional 3 sample cafes for dev).
- [ ] Scaffold `apps/api` Express app with `env.ts`, `error-handler.ts`, `validate.ts`, `/health`, and wire into `turbo.json`.

## Phase 2: Better Auth, Onboarding & S3 Uploads
- [ ] Configure Better Auth on `apps/api` (`/api/auth/*`) with Drizzle adapter, Google OAuth, `emailOTP`, `emailAndPassword` (public signup disabled), and `bearer` plugin for future mobile.
- [ ] Build `requireAuth`, `requireRole`, `requireOnboardedCustomer`, `requireCafeAccess` middleware.
- [ ] Implement `/api/v1/me`, `/api/v1/customers/onboarding`, and `/api/v1/super-admin/cafes` (cafe + `CAFE_ADMIN` provisioning).
- [ ] Implement S3 presigned URL service (`POST /api/v1/uploads/presign`, `GET /api/v1/uploads/private-url`) tested against local MinIO.

## Phase 3: Core Business APIs (Listings, Orders, Payments, QR, Settlements)
- [ ] Build Public endpoints: categories, cafes with live queue wait, paginated food listings, cross-cafe `/compare`, item detail + reviews.
- [ ] Build Cafe Admin endpoints: profile & bank accounts, menu CRUD + prep times, payment verification (`CONFIRMED` + `isCommissionBillable = true`), status transitions, QR & dashboard serve verification (`COMPLETED`).
- [ ] Build Customer Order endpoints: `/quote`, single-cafe `POST /api/orders` (ASAP + scheduled), `/payment-proof`, `/cancel`, verified `/reviews`.
- [ ] Build Super Admin endpoints: categories CRUD, per-cafe commission mode, settlement verification, onboarding analytics.
- [ ] Write unit + integration tests for commission math (all 3 modes), single-cafe validation, ETA calculation, and atomic payment confirmation.

## Phase 4: Realtime, Web Push & 10:00 PM EAT Cron Jobs
- [ ] Wire Socket.IO with Better Auth session room isolation (`user:{id}`, `cafe:{cafeId}`).
- [ ] Wire `web-push` VAPID notifications + persisted `notifications` table.
- [ ] Implement `croner` jobs in `Africa/Addis_Ababa`:
  - `22:00 EAT` nightly `daily_settlements` generator (idempotent via `settlementId IS NULL` + `UNIQUE(cafeId, settlementDate)`).
  - 60s `ALMOST_READY` threshold alert sweeper & 15-min `AWAITING_PAYMENT` timeout expiry.

## Phase 5: Frontend — Public & Customer Experience (`apps/web`)
- [ ] Build shared app shell (header, search, cart drawer, notification bell, theme toggle) using `@workspace/ui` + Hugeicons.
- [ ] Build `/` public food catalog + `/compare` side-by-side cafe comparison + `/cafes/[slug]` + `/items/[id]`.
- [ ] Build `/login` (Google + Email OTP + Partner Cafe toggle) + `/onboarding` (student/teacher stats).
- [ ] Build single-cafe Cart (with cafe-switch confirmation modal) -> `/checkout` (ASAP vs Scheduled pickup + fee transparency) -> `/orders/[id]/pay` (bank copy + S3 proof upload).
- [ ] Build `/orders/[id]` live Socket.IO tracker, QR code + 6-char pickup code display, Web Push opt-in, and verified item review form.

## Phase 6: Frontend — Cafe Admin Dashboard (`apps/web/app/cafe/*`)
- [ ] Build `/cafe/settings` (first-login setup wizard, hours, kitchen concurrency, bank/Telebirr accounts).
- [ ] Build `/cafe` live operations board (payment proof lightbox verification, active ASAP queue, scheduled cook-start reminders, one-click status & "Mark Served").
- [ ] Build `/cafe/scan` browser camera QR scanner + manual 6-char code lookup.
- [ ] Build `/cafe/menu` food CRUD with S3 image upload & prep times.
- [ ] Build `/cafe/settlements` nightly 10 PM statement history + settlement proof upload.

## Phase 7: End-to-End Verification & Launch Readiness
- [ ] Test full E2E journeys across mobile (375px) & desktop viewports:
  1. Guest browse & compare -> Google/OTP login -> Onboarding -> Order -> Bank proof -> Cafe verify -> Almost Ready Web Push -> QR scan -> Verified review.
  2. Nightly 10:00 PM EAT settlement across all 3 commission modes (`CUSTOMER_PAYS`, `SPLIT`, `CAFE_ABSORBS`).
  3. Cross-tenant isolation tests (Cafe A cannot read/mutate Cafe B orders or settlements).
- [ ] Configure production Postgres, Cloudflare R2 / S3, Google OAuth redirect URIs, Resend SMTP, and deploy `apps/web` + `apps/api`.
