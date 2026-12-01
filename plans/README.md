# ontime.et — Master Architecture & Product Plan

> **Project:** `ontime.et` (University Cafe Food Pre-Ordering & Pickup Platform)
> **Status:** Approved Planning Baseline (supersedes the earlier `context.md` Estud Cafe draft)
> **Timezone Context:** Ethiopia — East Africa Time (`Africa/Addis_Ababa`, `UTC+3`)
> **Currency:** Ethiopian Birr (`ETB`)

---

## 1. Executive Summary

`ontime.et` eliminates the 20–60 minute physical queues at university cafes for **students** and **teachers**. Customers browse public food listings across partnered cafes, compare prices, preparation times, and verified star ratings, add items from a cafe to their cart, select **ASAP** or a **scheduled future pickup time**, pay directly into the cafe's mobile banking/bank account, and upload payment proof.

Once the Cafe Admin verifies payment, the order enters the preparation queue with a live queue-adjusted ETA. The system notifies the customer shortly before the food is ready and issues a signed QR code (+ 6-character fallback code) that the Cafe Admin scans (or marks served on the dashboard) upon handover.

`ontime.et` earns a flat **5.00 ETB commission per billable order** (configurable per cafe as customer-paid, 50/50 split, or cafe-absorbed). A nightly cron job at **10:00 PM EAT (22:00 UTC+3)** generates each cafe's daily settlement statement for clean, transparent settlement.

---

## 2. How This Plan Relates to `context.md`

The earlier `context.md` ("Estud Cafe") served as an initial conceptual draft and contained outdated stack and product assumptions. All conflicts have been resolved with the product owner:

| Area | Old `context.md` Draft | Confirmed `ontime.et` Plan |
| --- | --- | --- |
| Core product | Seat/time-slot reservations + optional food | **Pure food pre-ordering & pickup** (no seat reservations; supports ASAP + scheduled pickup times) |
| Target users | Students only | **Students and teachers** (plus public food browsing) |
| Actors | Student, Cafe Staff, Cafe Manager, Admin | **3 API roles** (`CUSTOMER`, `CAFE_ADMIN`, `SUPER_ADMIN`); `apps/web` serves Customer + Cafe Admin; `SUPER_ADMIN` is API-only for now |
| Payments | Simulated prototype payment only | **Real manual mobile banking** directly to cafe bank accounts + screenshot/reference verification |
| Revenue model | None | **5 ETB/order commission** (3 per-cafe split modes) + **10:00 PM EAT nightly settlement ledger** |
| Frontend stack | Plain React SPA | **Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + `@workspace/ui` (shadcn Base Luma)** |
| Backend stack | Express + MongoDB + Mongoose | **Express + TypeScript + PostgreSQL + Drizzle ORM + Zod** |
| Auth | Custom JWT | **Better Auth** (Google OAuth + Email OTP for customers; Email+Password or Email OTP for provisioned admins) |
| Storage | Unspecified | **S3-compatible object storage** (MinIO in Docker locally; R2/S3 in production) |
| Monorepo | Separate folders | **pnpm + Turborepo** (`apps/web`, `apps/api`, `packages/db`, `packages/shared`, `packages/ui`) |

---

## 3. Plan Directory Index

### 00. Decisions
- [Decision Log](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/00-decisions/decision-log.md) — Numbered product & technical decisions (`D-01` through `D-22`).

### 01. Product & Business Rules
- [Product Overview](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/01-product/product-overview.md) — Vision, campus problem, initial 3-cafe rollout, and future mobile/admin expansion.
- [Roles & Permissions](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/01-product/roles-and-permissions.md) — `CUSTOMER`, `CAFE_ADMIN`, and `SUPER_ADMIN` boundaries, account provisioning, and capability matrix.
- [User Flows](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/01-product/user-flows.md) — End-to-end journeys for public comparison, onboarding, checkout, payment proof, queue/ETA, QR pickup, and verified reviews.
- [Business Rules](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/01-product/business-rules.md) — Commission math, 10:00 PM EAT nightly settlements, single-cafe cart rules, ETA formula, and order state transitions.

### 02. Technical Architecture
- [Monorepo & Tech Stack](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/02-architecture/monorepo-and-stack.md) — Turborepo workspace topology (`apps/web`, `apps/api`, `packages/db`, `packages/shared`, `packages/ui`).
- [Auth & Onboarding](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/02-architecture/auth-and-onboarding.md) — Better Auth configuration, passwordless customer auth, provisioned cafe auth, and onboarding gate.
- [Storage, Realtime & Cron](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/02-architecture/storage-and-realtime.md) — S3/MinIO presigned uploads, Socket.IO + Web Push alerts, and `Africa/Addis_Ababa` cron jobs.
- [Security & Data Integrity](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/02-architecture/security-and-integrity.md) — Server-side pricing, tenant isolation, signed QR verification, upload validation, and rate limits.

### 03. Database Design (PostgreSQL + Drizzle)
- [Schema Overview](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/03-database/schema-overview.md) — ERD, monetary storage (`integer` santim/cents), indexing strategy, and Drizzle conventions.
- [Drizzle Tables Specification](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/03-database/drizzle-tables.md) — Column-by-column specification for all tables and relations.

### 04. API Specification (Express + Zod)
- [API Conventions](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/04-api/api-conventions.md) — Response format, error codes, Zod request validation, pagination, and auth middleware.
- [Endpoints Reference](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/04-api/endpoints.md) — Full REST endpoint catalog grouped by module.

### 05. UI / UX & Frontend Architecture
- [Design System](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/05-design/design-system.md) — Grounded in the existing `packages/ui/src/styles/globals.css` tokens, fonts (`Raleway`, `Roboto`, `Geist Mono`), and `Hugeicons`.
- [Customer Pages](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/05-design/customer-pages.md) — Public listing, cross-cafe comparison, cafe menu, cart/checkout, order tracker + QR, onboarding.
- [Cafe Dashboard Pages](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/05-design/cafe-dashboard-pages.md) — Profile/bank setup, payment verification queue, kitchen prep board, QR camera scanner, menu management, daily settlement ledger.

### 06. Infrastructure & Local Development
- [Docker & Environment Setup](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/06-infrastructure/docker-and-env.md) — Using root `docker-compose.yml` (Postgres 16 + MinIO), environment variables, and scripts.

### 07. Implementation Roadmap
- [Implementation Phases](file:///C:/Users/CODE/Workspaces/Startup/ontime/plans/07-roadmap/implementation-phases.md) — Ordered build phases from scaffold to QA and deployment.
