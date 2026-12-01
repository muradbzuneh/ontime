<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# ontime.et — Agent & Engineering Rules

> **Living Document:** This file defines the working rules, conventions, and quality gates for **ontime.et**. It will evolve as new packages, services, and definitions are added. When a product or architectural decision changes, update `plans/00-decisions/decision-log.md` (and this file if conventions change) alongside your work.

---

## 1. Authoritative Context & Installed Skills

1. **Read the Plans First:** `plans/` is the single source of truth for product scope, business rules, Drizzle schema, Express API contracts, UI architecture, and build phases. Start at `plans/README.md` before designing or implementing any feature. (The root `context.md` attachment from earlier discussions is superseded by `plans/`.)
2. **Use Installed Skills:** Before implementing or modifying authentication, sessions, OTP, OAuth, or auth security, read the relevant skill instructions in `.agents/skills/`:
   - `.agents/skills/create-auth/SKILL.md`
   - `.agents/skills/better-auth-best-practices/SKILL.md`
   - `.agents/skills/better-auth-security-best-practices/SKILL.md`
   - `.agents/skills/email-and-password-best-practices/SKILL.md`
3. **Next.js Docs:** Before writing Next.js code in `apps/web`, check `apps/web/node_modules/next/dist/docs/` for current APIs (async `params`/`searchParams`, `cookies()`, `headers()`, App Router conventions).

---

## 2. Git Branching & Commit Best Practices

### Branching Policy
- **Default to a dedicated branch:** Unless the user explicitly instructs you to work directly on `main` (or specifies a target branch), **always create and switch to a new descriptive branch** before making implementation changes:
  - `feat/<scope>` — new features (e.g., `feat/db-schema`, `feat/order-checkout`)
  - `fix/<scope>` — bug fixes (e.g., `fix/eta-queue-calc`)
  - `chore/<scope>` — tooling, dependencies, infra, config (e.g., `chore/api-scaffold`)
  - `docs/<scope>` — documentation & plan updates
- Check `git status` and current branch before starting; never silently commit feature code directly to `main`.

### Commit Best Practices
- Use **Conventional Commits**: `<type>(<scope>): <imperative summary>` (e.g., `feat(shared): add commission and ETA Zod schemas`, `fix(api): enforce cafeId tenant check on order verify`).
- Keep commits **atomic and focused** on a single logical change; do not mix unrelated refactors with feature work.
- **Never commit secrets or local artifacts:** Ensure `.env*`, credentials, local upload blobs, or generated build outputs stay untracked.
- **Verify before committing:** Run the verification checklist (Section 4) before finalizing commits so every commit leaves the branch green.

---

## 3. Architecture, Type Safety & Validation Standards

### Monorepo Boundaries
- `apps/web` — Next.js 16 frontend (Public catalog & comparison, Customer flow, Cafe Admin `/cafe/*` dashboard). Uses `@workspace/ui` and `@workspace/shared`.
- `apps/api` — Express + TypeScript + Better Auth (`/api/auth/*`) + REST (`/api/v1/*`) + Socket.IO + `Africa/Addis_Ababa` cron jobs. Uses `@workspace/db` and `@workspace/shared`.
- `packages/db` — PostgreSQL + Drizzle ORM schemas, relations, migrations, and seeders.
- `packages/shared` — Shared Zod schemas, inferred TypeScript types, domain constants, and pure calculators (`calculateCommissionSplit`, `calculateOrderEta`, `formatEtb`).
- `packages/ui` — Shared shadcn (`base-luma`) components, Tailwind v4 tokens (`globals.css`), and `@hugeicons/react`.

### End-to-End Type Safety
- **Zero `any` escapes:** Avoid `any`, unsafe `as` assertions, and `@ts-ignore` / `@ts-expect-error`. Derive types from **Drizzle schemas** (`InferSelectModel` / `InferInsertModel`) and **Zod schemas** (`z.infer<typeof ...>`).
- **Shared Contracts:** Define request/response/form schemas once in `packages/shared` and import them in both `apps/api` and `apps/web` so frontend and backend cannot drift.

### Validation & Domain Integrity
- **Validate at every boundary:**
  - All Express routes MUST validate `body`, `query`, and `params` with Zod middleware before reaching controllers/services.
  - All environment configs (`apps/api`, `packages/db`, `apps/web`) MUST be validated at startup with Zod (fail fast on missing keys).
  - All forms on `apps/web` MUST validate with the matching `@workspace/shared` Zod schema.
- **Never trust the client:**
  - Recompute item prices, single-cafe checks, commission fees (`500` santim = `5.00 ETB` split per cafe mode), totals, and queue ETAs exclusively on the server from PostgreSQL state.
  - Store money as **integer santim** (`1 ETB = 100 santim`) — never floating-point Birr for calculations.
  - Enforce **role (`CUSTOMER`, `CAFE_ADMIN`, `SUPER_ADMIN`)** and **tenant (`cafeId`) / ownership (`customerId`)** guards on every protected Express route.
  - Use `Africa/Addis_Ababa` (`UTC+3`) explicitly for scheduled pickup rules and nightly 10:00 PM settlement cutoffs.
- **UI & Design Rules:**
  - Reuse `@workspace/ui` primitives and CSS variables from `packages/ui/src/styles/globals.css`; avoid hardcoded hex colors or duplicate UI primitives.

---

## 4. Verification & Quality Gates

Before reporting any task complete (and before committing):

1. **Typecheck:** Run `pnpm typecheck` across the monorepo (must exit `0` with zero errors).
2. **Lint & Format Check:** Run `pnpm lint` (and check formatting via `prettier` if configured in the workspace).
3. **Build Check:** Run `pnpm build` whenever adding/modifying routes, shared packages, exports, or Next.js/Express entrypoints.
4. **Automated Tests:** Run relevant unit/integration tests for any modified domain logic (especially commission splits, order state transitions, ETA calculations, auth/role guards, and single-cafe checkout validation).
5. **Database & Infra Checks (when touching schema/Docker):**
   - Verify `docker compose up -d` starts healthy `postgres` and `minio` containers.
   - Verify Drizzle schema generation/push/migrations apply cleanly without drift.
6. **Honest Reporting:** Only report checks as passing if you ran them **after your final edit** and observed all cases pass. If a check could not run (e.g., Docker daemon stopped, missing OAuth secrets), state that explicitly.

