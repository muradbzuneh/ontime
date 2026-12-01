# Monorepo & Tech Stack — ontime.et

## 1. Existing Workspace Baseline

Verified in the repository root (`pnpm-workspace.yaml`, `package.json`, `turbo.json`):
- **Package Manager:** `pnpm@11.25.0`, Node `>=20.9.0`
- **Monorepo Orchestrator:** Turborepo (`turbo.json` with `build`, `lint`, `format`, `typecheck`, `dev`)
- **Existing Packages:**
  - `apps/web` — Next.js `16.4.6`, React `19.3.1`, Tailwind CSS v4, `@workspace/ui`, `@hugeicons/react`, `recharts`, `date-fns`, `next-themes`
  - `packages/ui` — Shared shadcn (`base-luma` style) components + `globals.css`
  - `packages/eslint-config`
  - `packages/typescript-config`

---

## 2. Target Monorepo Layout

```text
ontime/
├── docker-compose.yml              # PostgreSQL 16 (UTC+3) + MinIO (S3-compatible) + bucket init
├── .env.example                    # Root env template for Docker & workspace apps
├── apps/
│   ├── web/                        # Next.js 16 frontend (Public, Customer, Cafe Admin Dashboard)
│   └── api/                        # Express + TypeScript + Better Auth + Socket.IO + Cron
│   └── (future) admin/             # Dedicated Super Admin Next.js app (outside apps/web, later phase)
├── packages/
│   ├── db/                         # Drizzle ORM schema, Postgres connection pool, migrations & seeders
│   ├── shared/                     # Zod validation schemas, inferred TS types, constants, ETA & commission utils
│   ├── ui/                         # Existing shadcn/Base-UI components & theme tokens
│   ├── eslint-config/              # Shared ESLint configs
│   └── typescript-config/          # Shared tsconfig presets
└── plans/                          # This architecture & planning documentation
```

---

## 3. Package Responsibilities & Dependency Graph

```text
apps/web  ──► @workspace/ui, @workspace/shared
apps/api  ──► @workspace/db, @workspace/shared
packages/db ──► @workspace/shared (enums/constants only if needed)
```

### `packages/shared`
Zero-side-effect pure TypeScript + Zod package consumed by both `apps/web` and `apps/api` (and future `apps/admin` / mobile app):
- **Enums & Constants:** `USER_ROLES`, `ORDER_STATUSES`, `COMMISSION_MODES`, `PICKUP_MODES`, `PAYMENT_METHODS`, `PLATFORM_COMMISSION_SANTIM = 500` (`5.00 ETB`).
- **Zod Schemas:** Request & form validation schemas (onboarding, cafe setup, bank account, menu item, create order, payment proof, review, settlement proof, category CRUD, admin cafe provisioning).
- **Pure Domain Calculators:**
  - `calculateCommissionSplit(subtotalSantim, mode)` -> `{ customerFeeSantim, cafeFeeSantim, platformCommissionSantim, totalSantim }`
  - `calculateOrderEta({ items, activeQueue, concurrentCapacity, now, scheduledFor })`
  - `formatEtb(santim)` -> `"125.00 ETB"`
  - `isValidOrderTransition(from, to, actorRole)`

### `packages/db`
- `drizzle-orm` + `postgres` (or `pg`) + `drizzle-kit`
- Exports typed `db` instance, all table definitions (`src/schema/*.ts`), relations, and helper transaction wrapper.
- Owns `drizzle.config.ts`, SQL migrations (`drizzle/`), and idempotent seed script (`src/seed.ts`: initial campus, DB-backed categories, optional dev Super Admin + 3 sample cafes).

### `apps/api`
- **Express 5 / 4 + TypeScript** (`tsx` in dev, compiled `tsup`/`tsc` for prod)
- **Better Auth** mounted at `/api/auth/*` via `toNodeHandler(auth)` (before `express.json()` so Better Auth parses raw/auth bodies cleanly!)
- **REST API** mounted at `/api/v1/*` with Zod validation middleware & typed error handler
- **Socket.IO** attached to the HTTP server for real-time order queue, payment alerts, and customer status pushes
- **Cron / Background Jobs** (`node-cron` or `croner` with explicit `timezone: "Africa/Addis_Ababa"`):
  - `0 22 * * *` (10:00 PM EAT): Daily commission settlement generator
  - `* * * * *` (every 60s): `AWAITING_PAYMENT` 15-min auto-expiry + `PREPARING` -> `ALMOST_READY` threshold alerts

### `apps/web`
- Next.js 16 App Router (Server Components for fast SEO-friendly public food listing & comparison, Client Components for cart, realtime tracker, QR display, and Cafe Dashboard).
- Remember `AGENTS.md`: Next.js 16 has breaking changes vs older versions — always consult `apps/web/node_modules/next/dist/docs/` before writing Next.js code (e.g., async `params`/`searchParams`, `cookies()`, `headers()`, proxy/middleware conventions).
