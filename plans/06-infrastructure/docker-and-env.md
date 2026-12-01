# Docker & Environment Setup — ontime.et

## 1. Local Development Services (`docker-compose.yml`)

A root `docker-compose.yml` is already configured in the repository with:
1. **`postgres` (`postgres:16-alpine`)**:
   - Port `5432`
   - Database: `ontime`, User: `ontime`, Password: `ontime_dev_password`
   - Container timezone set to `Africa/Addis_Ababa` (`UTC+3`)
   - Persistent volume `ontime_pgdata` + `pg_isready` healthcheck
2. **`minio` (`minio/minio:latest`)**:
   - S3-compatible object storage API on port `9000`
   - Web console on port `9001` (`http://localhost:9001`)
   - Persistent volume `ontime_minio_data`
3. **`minio-init` (`minio/mc:latest`)**:
   - Runs automatically once MinIO is healthy to create the `ontime-uploads` bucket and allow public read on `/public/*` prefixes (while keeping `/private/*` payment & settlement proofs strictly private).

### Common Docker Commands
```bash
# Start Postgres + MinIO in background
docker compose up -d

# Check container health
docker compose ps

# Stop services (keeps data volumes)
docker compose down
```

---

## 2. Environment Variables Catalogue

Create `.env` files per app (or root `.env` loaded by Turborepo / dotenv; never commit `.env` files — `.gitignore` already ignores `.env*`).

### `packages/db` & `apps/api`
```env
NODE_ENV=development
PORT=4000
TZ=Africa/Addis_Ababa

# PostgreSQL (matches docker-compose.yml)
DATABASE_URL=postgresql://ontime:ontime_dev_password@localhost:5432/ontime

# Better Auth
BETTER_AUTH_SECRET=replace-with-32-plus-char-random-secret
BETTER_AUTH_URL=http://localhost:4000
CORS_ORIGINS=http://localhost:3000

# Google OAuth (Customers)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Email OTP Delivery (Resend or SMTP)
RESEND_API_KEY=...
EMAIL_FROM=ontime.et <noreply@ontime.et>

# S3-Compatible Storage (MinIO locally; R2 / S3 in prod)
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=ontime-uploads
S3_ACCESS_KEY_ID=ontime_minio
S3_SECRET_ACCESS_KEY=ontime_minio_secret
S3_FORCE_PATH_STYLE=true
S3_PUBLIC_BASE_URL=http://localhost:9000/ontime-uploads

# Security & QR Signing
QR_SIGNING_SECRET=replace-with-hmac-secret

# Web Push (VAPID keys generated via `npx web-push generate-vapid-keys`)
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:support@ontime.et

# Platform Bank Details (shown to Cafe Admins on /cafe/settlements)
PLATFORM_SETTLEMENT_ACCOUNTS_JSON=[{"provider":"CBE","accountName":"ontime.et","accountNumber":"1000000000000"}]
```

### `apps/web`
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
NEXT_PUBLIC_VAPID_PUBLIC_KEY=...
```

---

## 3. Monorepo Scripts (`turbo.json`)

- `pnpm dev` — Runs `apps/web` (`:3000`) and `apps/api` (`:4000`) concurrently via Turborepo.
- `pnpm build` — Builds `packages/shared`, `packages/db`, `apps/api`, and `apps/web`.
- `pnpm typecheck` — Runs `tsc --noEmit` across all workspaces.
- `pnpm lint` — Runs ESLint across all workspaces.
- `pnpm --filter @workspace/db db:push` / `db:migrate` / `db:seed` — Pushes Drizzle schema and seeds initial campus, DB categories, and dev test cafes.
