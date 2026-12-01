# REST Endpoints Reference — ontime.et

All request/response schemas are shared with `apps/web` via `@workspace/shared`.

---

## 1. Public Discovery & Comparison *(No Auth Required)*

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/public/categories` | List active DB-managed food categories sorted by `sortOrder` |
| `GET` | `/api/v1/public/cafes` | List active cafes with live queue wait estimate (`queueDelayMinutes`) & open status |
| `GET` | `/api/v1/public/cafes/:slug` | Cafe profile, active bank provider names (not account numbers publicly until checkout/order), menu items & ratings |
| `GET` | `/api/v1/public/listings` | Paginated food catalog across all cafes; filters: `q`, `categoryId`, `cafeId`, `maxPriceEtb`, `minRating`, `availableOnly`, `sort` (`price_asc`, `price_desc`, `rating_desc`, `prep_asc`) |
| `GET` | `/api/v1/public/compare` | Side-by-side comparison by query `q` or `itemIds[]` showing price, customer fee hint, prep time, live queue wait, star rating, and recent review excerpts per cafe |
| `GET` | `/api/v1/public/menu-items/:id` | Single food item detail + paginated verified reviews |

---

## 2. Session, Onboarding & Notifications *(Authenticated)*

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| `ALL` | `/api/auth/*` | Public/Auth | Better Auth handlers (Google OAuth, Email OTP, Email+Password, `/get-session`, `/sign-out`) |
| `GET` | `/api/v1/me` | Any Auth | Current user + `customerProfile` (if Customer) or `cafe` summary (if Cafe Admin) |
| `POST` | `/api/v1/customers/onboarding` | `CUSTOMER` | Save `userType` (`STUDENT`\|`TEACHER`), `phoneNumber`, `campusId`, `department`, `universityIdNumber`, `referralSource` |
| `PATCH` | `/api/v1/customers/profile` | `CUSTOMER` | Update editable profile fields |
| `POST` | `/api/v1/push-subscriptions` | Any Auth | Register browser Web Push subscription |
| `GET` | `/api/v1/notifications` | Any Auth | List notifications + unread count |
| `PATCH` | `/api/v1/notifications/:id/read` | Any Auth | Mark one notification read |
| `PATCH` | `/api/v1/notifications/read-all` | Any Auth | Mark all notifications read |

---

## 3. Uploads *(Authenticated)*

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/uploads/presign` | Auth | Returns 5-min S3 presigned `PUT` URL (`purpose`: `CAFE_LOGO` \| `CAFE_COVER` \| `MENU_ITEM` \| `PAYMENT_PROOF` \| `SETTLEMENT_PROOF`) |
| `GET` | `/api/v1/uploads/private-url` | Auth | Returns short-lived presigned `GET` URL for authorized `PAYMENT_PROOF` or `SETTLEMENT_PROOF` keys |

---

## 4. Customer Orders, Payment Proof & Reviews *(`CUSTOMER` + Onboarded)*

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/orders/quote` | Preview server-computed subtotal, commission fee (`+5`, `+2.50`, or `0 ETB`), total, and live queue ETA before placing order |
| `POST` | `/api/v1/orders` | Create single-cafe order (`ASAP` or `SCHEDULED`); returns order + cafe's active bank accounts + `paymentExpiresAt` |
| `GET` | `/api/v1/orders` | List customer's active & historical orders |
| `GET` | `/api/v1/orders/:id` | Order detail, live ETA, queue position, bank accounts (if unpaid), QR token & 6-char `pickupCode` |
| `POST` | `/api/v1/orders/:id/payment-proof` | Submit S3 `screenshotKey` + optional `transactionReference` + `cafeBankAccountId`; moves to `PAYMENT_SUBMITTED` |
| `PATCH` | `/api/v1/orders/:id/cancel` | Cancel own order (only while `AWAITING_PAYMENT` or `PAYMENT_SUBMITTED`) |
| `POST` | `/api/v1/orders/:id/reviews` | Submit verified 1–5 star rating + comment for an item in a `COMPLETED` order |

---

## 5. Cafe Admin Dashboard *(`CAFE_ADMIN` — Scoped to `req.user.cafeId`)*

### Profile & Bank Accounts
| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/cafe/profile` | Get assigned cafe settings, commission mode (read-only), and bank accounts |
| `PATCH` | `/api/v1/cafe/profile` | Update name, description, location, phone, hours, `logoKey`, `coverImageKey`, `maxConcurrentOrders`, `almostReadyLeadMinutes`, `isAcceptingOrders` |
| `POST` | `/api/v1/cafe/bank-accounts` | Add bank / Telebirr account |
| `PATCH` | `/api/v1/cafe/bank-accounts/:id` | Update / toggle active status of bank account |
| `DELETE` | `/api/v1/cafe/bank-accounts/:id` | Remove bank account |

### Menu Management
| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/cafe/menu` | List all cafe menu items (including unavailable/archived) |
| `POST` | `/api/v1/cafe/menu` | Create menu item (`name`, `categoryId`, `priceSantim`, `estimatedPrepMinutes`, `imageKey`, `description`) |
| `PATCH` | `/api/v1/cafe/menu/:id` | Edit details, price, prep time, availability (`isAvailable`), or archive |

### Orders, Payment Verification & QR Pickup
| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/cafe/orders` | Filterable orders (`status`, `pickupMode`, `date`), includes presigned proof image URLs & customer name/phone |
| `PATCH` | `/api/v1/cafe/orders/:id/verify-payment` | `{ decision: 'APPROVE' \| 'REJECT', rejectionReason? }` -> sets `CONFIRMED` + `isCommissionBillable = true` or `REJECTED` |
| `PATCH` | `/api/v1/cafe/orders/:id/status` | Advance order (`PREPARING`, `ALMOST_READY`, `READY`, `COMPLETED` — supports direct dashboard serve!) |
| `POST` | `/api/v1/cafe/orders/verify-qr` | Verify `{ qrToken }` or `{ pickupCode }` -> validates cafe ownership & status -> marks `COMPLETED` |

### Nightly Commission Settlements
| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/cafe/settlements` | List daily 10 PM EAT statements + itemized billable order summary + `ontime.et` platform bank details |
| `POST` | `/api/v1/cafe/settlements/:id/proof` | Upload settlement transfer screenshot + reference -> moves to `PROOF_SUBMITTED` |

---

## 6. Super Admin API *(`SUPER_ADMIN` — API-only in MVP, future `apps/admin`)*

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/admin/cafes` | Create cafe + provision basic `CAFE_ADMIN` login account |
| `PATCH` | `/api/v1/admin/cafes/:id/commission` | Set per-cafe `commissionMode` (`CUSTOMER_PAYS` \| `SPLIT` \| `CAFE_ABSORBS`) |
| `GET` | `/api/v1/admin/categories` | List all categories |
| `POST` | `/api/v1/admin/categories` | Create DB category |
| `PATCH` | `/api/v1/admin/categories/:id` | Update/reorder/deactivate category |
| `GET` | `/api/v1/admin/settlements` | List all cafe settlements across platform (`status`, `date`, `cafeId`) |
| `PATCH` | `/api/v1/admin/settlements/:id/verify` | Verify (`SETTLED`) or dispute (`DISPUTED`) cafe settlement proof |
| `POST` | `/api/v1/admin/settlements/run-now` | Manual trigger for settlement aggregation (for testing/recovery) |
| `GET` | `/api/v1/admin/analytics/overview` | Customer onboarding stats (`STUDENT` vs `TEACHER`, `referralSource` breakdown), order volume, commission summary |
