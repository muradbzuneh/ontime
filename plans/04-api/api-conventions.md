# API Conventions (`apps/api` — Express + Zod)

## 1. Base URL & Versioning

- Auth endpoints (Better Auth): `/api/auth/*`
- Business REST API: `/api/v1/*`
- Healthcheck: `GET /health` (verifies Postgres `SELECT 1` + S3 connectivity)
- WebSocket (Socket.IO): `/socket.io` on the same HTTP server

---

## 2. Express Module Structure

```text
apps/api/src/
├── config/
│   ├── env.ts                 # Zod-validated environment variables
│   ├── auth.ts                # Better Auth instance (Google + Email OTP + Email/Pass + Drizzle)
│   └── s3.ts                  # S3Client for MinIO / Cloudflare R2 / AWS S3
├── middleware/
│   ├── auth.ts                # requireAuth, requireRole(...), requireOnboardedCustomer, requireCafeAccess
│   ├── validate.ts            # validate({ body, query, params }) using @workspace/shared Zod schemas
│   ├── rate-limit.ts          # Auth / upload / order rate limiters
│   └── error-handler.ts       # Central typed AppError + Drizzle + Zod error mapper
├── modules/
│   ├── public/                # Listings, cross-cafe compare, categories, cafe profiles, item reviews
│   ├── customers/             # Onboarding, customer profile, push subscriptions
│   ├── orders/                # Order creation, ETA, payment proof upload, live status, QR payload, reviews
│   ├── cafe-admin/            # Cafe setup, bank accounts, menu CRUD, payment verification, queue, QR verify, settlements
│   ├── notifications/         # List, unread count, mark read
│   ├── uploads/               # S3 presigned PUT & authorized private GET URLs
│   └── super-admin/           # Provision cafes/admins, commission mode, categories CRUD, settlement verification
├── jobs/
│   ├── settlement-cron.ts     # 22:00 EAT nightly settlement generator
│   └── order-sweeper.ts       # 60s almost-ready alert + unpaid payment expiry
├── realtime/
│   └── socket.ts              # Socket.IO server & typed room emitters
├── app.ts
└── server.ts
```

---

## 3. Standard Response Envelope

### Success
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 48
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "MIXED_CAFE_CART",
    "message": "All items in an order must belong to the same cafe.",
    "details": []
  }
}
```

---

## 4. Standard Error Codes

| HTTP Status | Error Code | Meaning |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Zod body/query/param validation failed |
| `401` | `UNAUTHORIZED` | Missing or expired Better Auth session |
| `403` | `ONBOARDING_REQUIRED` | Customer has not completed `/onboarding` |
| `403` | `FORBIDDEN` | Role mismatch or cross-cafe tenant access attempt |
| `404` | `NOT_FOUND` | Resource does not exist |
| `409` | `MIXED_CAFE_CART` | Items in order belong to multiple cafes |
| `409` | `ITEM_UNAVAILABLE` | One or more menu items became unavailable or archived |
| `409` | `CAFE_CLOSED` | Cafe is not accepting orders or outside scheduled hours |
| `409` | `INVALID_STATUS_TRANSITION` | Order/settlement cannot move from current state to target state |
| `409` | `ALREADY_REVIEWED` | Duplicate review for same `(orderId, menuItemId)` |
| `429` | `RATE_LIMITED` | Too many requests |
