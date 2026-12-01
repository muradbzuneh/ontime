# ontime.et

**University cafe food pre-ordering, live queue ETA, manual mobile-banking verification, and QR pickup platform** for Ethiopian campuses.

Built as a type-safe **pnpm + Turborepo** monorepo targeting **East Africa Time (`Africa/Addis_Ababa`, UTC+3)** and **Ethiopian Birr (`ETB`)**.

---

## Core Product Capabilities (Planned & In-Progress)

- **Public Food Discovery & Cross-Cafe Comparison:** Browse dishes across partnered campus cafes with photos, prices, estimated prep times, live queue delays, and verified star ratings/reviews.
- **ASAP & Scheduled Pickup:** Order for immediate preparation or schedule a future pickup time so cafe kitchens know when to start cooking.
- **Direct Mobile Banking + Manual Proof:** Customers pay directly to the ordered cafe's bank/Telebirr account and upload payment proof (S3-compatible storage) for one-click Cafe Admin verification.
- **Live Queue ETA & "Almost Ready" Alerts:** Real-time Socket.IO and Web Push notifications keep students and teachers updated without standing in 20–60 minute lines.
- **QR & Dashboard Pickup Verification:** Signed QR tokens + 6-character fallback codes verified via the Cafe Admin browser camera scanner or directly on the dashboard.
- **Transparent 5.00 ETB Commission & Nightly Settlement:** Per-cafe configurable split (`CUSTOMER_PAYS`, `SPLIT`, `CAFE_ABSORBS`) aggregated nightly at **10:00 PM EAT** via an idempotent cron job.

---

## Monorepo Structure

### Currently Present in Repository
- `apps/web` — Next.js 16 (App Router) + React 19 + Tailwind CSS v4 frontend
- `packages/ui` — Shared shadcn (`base-luma`) component library, CSS tokens, and `@hugeicons/react`
- `packages/eslint-config` & `packages/typescript-config` — Shared lint & TypeScript presets
- `docker-compose.yml` — Local PostgreSQL 16 (`Africa/Addis_Ababa`) and MinIO (S3-compatible object storage)
- `plans/` — Complete product, architecture, Drizzle schema, Express API, UI, and roadmap specifications
- `AGENTS.md` — Engineering, branching, type-safety, validation, and verification rules

### Planned Packages (see [Implementation Phases](plans/07-roadmap/implementation-phases.md))
- `apps/api` — Express + Better Auth (`/api/auth/*`) + REST (`/api/v1/*`) + Socket.IO + EAT cron jobs
- `packages/db` — PostgreSQL + Drizzle ORM schemas, migrations, and seeders
- `packages/shared` — Shared Zod schemas, TypeScript types, and pure commission/ETA calculators

---

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS v4, shadcn (`base-luma`), Hugeicons
- **Backend (Planned):** Express, TypeScript, Better Auth (Google OAuth + Email OTP + Email/Password), Socket.IO, `croner`
- **Database & Storage:** PostgreSQL 16 + Drizzle ORM, S3-compatible object storage (MinIO locally, R2/S3 in production)
- **Validation:** Zod (`@workspace/shared`) across API boundaries, env config, and forms

---

## Local Development

### 1. Prerequisites
- Node.js `>= 22.13.0`
- `pnpm` (`11.25.0`)
- Docker Desktop / Docker Engine

### 2. Start Local Services
```bash
docker compose up -d
```
Starts PostgreSQL (`localhost:5432`) and MinIO (`localhost:9000`, console `localhost:9001`).

### 3. Install & Run
```bash
pnpm install
pnpm dev
```

### 4. Workspace Verification
```bash
pnpm lint
pnpm --filter "!@workspace/ui" typecheck
pnpm build
```

---

## Documentation

- [Master Plan Index](plans/README.md)
- [Decision Log](plans/00-decisions/decision-log.md)
- [Agent & Engineering Rules](AGENTS.md)
- [Docker & Environment Setup](plans/06-infrastructure/docker-and-env.md)
