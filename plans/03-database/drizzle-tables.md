# Drizzle Tables Specification (`packages/db`)

All tables below live in `packages/db/src/schema/` and export typed Drizzle schemas + relations.

---

## 1. Better Auth Core Tables (`auth.ts`)
Generated/managed via Better Auth Drizzle adapter with extended user columns:
- `users`:
  - `id` (text PK)
  - `name` (text, not null)
  - `email` (text, unique, not null)
  - `emailVerified` (boolean, default `false`)
  - `image` (text, nullable)
  - `role` (enum `'CUSTOMER' | 'CAFE_ADMIN' | 'SUPER_ADMIN'`, default `'CUSTOMER'`, not null)
  - `cafeId` (uuid FK -> `cafes.id`, nullable — set for `CAFE_ADMIN`)
  - `onboardingCompleted` (boolean, default `false`, not null)
  - `isActive` (boolean, default `true`, not null)
  - `createdAt`, `updatedAt` (timestamptz)
- `sessions`, `accounts`, `verifications` (standard Better Auth tables for Google OAuth, Email OTP, Email+Password).

---

## 2. Campus & Customer Profile (`customers.ts`)

### `campuses`
- `id` (uuid PK)
- `name` (text, not null — e.g., `"Addis Ababa Science & Technology University"`)
- `shortCode` (text, unique, not null — e.g., `"AASTU"`)
- `city` (text, not null)
- `isActive` (boolean, default `true`)
- `createdAt`, `updatedAt`

### `customer_profiles`
- `userId` (text PK, FK -> `users.id` on delete cascade)
- `userType` (enum `'STUDENT' | 'TEACHER'`, not null)
- `phoneNumber` (text, not null — E.164 `+251...`)
- `campusId` (uuid FK -> `campuses.id`, not null)
- `department` (text, nullable)
- `universityIdNumber` (text, nullable)
- `referralSource` (text, nullable — analytics stat: `"FRIEND"`, `"CAMPUS_POSTER"`, `"SOCIAL_MEDIA"`, etc.)
- `createdAt`, `updatedAt`

---

## 3. Cafes & Bank Accounts (`cafes.ts`)

### `cafes`
- `id` (uuid PK)
- `campusId` (uuid FK -> `campuses.id`, not null)
- `name` (text, not null)
- `slug` (text, unique, not null)
- `description` (text, nullable)
- `locationOnCampus` (text, nullable — e.g., `"Block 12 Ground Floor"`)
- `phoneNumber` (text, nullable)
- `logoKey` (text, nullable — S3 key)
- `coverImageKey` (text, nullable — S3 key)
- `openingTime` (text, default `'07:00'` — `HH:mm` in EAT)
- `closingTime` (text, default `'20:00'` — `HH:mm` in EAT)
- `isAcceptingOrders` (boolean, default `false` — stays `false` until setup completed)
- `setupCompleted` (boolean, default `false`)
- `maxConcurrentOrders` (integer, default `3`, not null — kitchen parallelism for ETA)
- `almostReadyLeadMinutes` (integer, default `5`, not null)
- `commissionMode` (enum `'CUSTOMER_PAYS' | 'SPLIT' | 'CAFE_ABSORBS'`, default `'CUSTOMER_PAYS'`, not null — controlled by `SUPER_ADMIN`)
- `createdAt`, `updatedAt`

### `cafe_bank_accounts`
- `id` (uuid PK)
- `cafeId` (uuid FK -> `cafes.id` on delete cascade, not null)
- `providerName` (text, not null — e.g., `"CBE"`, `"Telebirr"`, `"Bank of Abyssinia"`, `"Awash Bank"`)
- `accountHolderName` (text, not null)
- `accountNumberOrPhone` (text, not null)
- `instructions` (text, nullable — e.g., `"Include your pickup code in the reason"`)
- `isActive` (boolean, default `true`, not null)
- `displayOrder` (integer, default `0`)
- `createdAt`, `updatedAt`

---

## 4. Categories & Menu (`menu.ts`)

### `categories` *(DB-managed, not hardcoded)*
- `id` (uuid PK)
- `name` (text, unique, not null — e.g., `"Breakfast"`, `"Traditional"`, `"Fast Food"`, `"Hot Drinks"`, `"Cold Drinks"`)
- `slug` (text, unique, not null)
- `description` (text, nullable)
- `iconName` (text, nullable)
- `sortOrder` (integer, default `0`, not null)
- `isActive` (boolean, default `true`, not null)
- `createdAt`, `updatedAt`

### `menu_items`
- `id` (uuid PK)
- `cafeId` (uuid FK -> `cafes.id` on delete cascade, not null)
- `categoryId` (uuid FK -> `categories.id`, not null)
- `name` (text, not null)
- `description` (text, nullable)
- `imageKey` (text, nullable — S3 key)
- `priceSantim` (integer, not null — e.g., `12000` = `120.00 ETB`)
- `estimatedPrepMinutes` (integer, not null — e.g., `15`)
- `isAvailable` (boolean, default `true`, not null)
- `isArchived` (boolean, default `false`, not null)
- `averageRatingX100` (integer, default `0`, not null — e.g., `475` = `4.75` stars)
- `reviewCount` (integer, default `0`, not null)
- `createdAt`, `updatedAt`

---

## 5. Orders, Payment Proofs & Settlements (`orders.ts`)

### `orders`
- `id` (uuid PK)
- `orderNumber` (text, unique, not null — e.g., `"ONT-20261201-0042"`)
- `customerId` (text FK -> `users.id`, not null)
- `cafeId` (uuid FK -> `cafes.id`, not null)
- `status` (enum `'AWAITING_PAYMENT' | 'PAYMENT_SUBMITTED' | 'CONFIRMED' | 'PREPARING' | 'ALMOST_READY' | 'READY' | 'COMPLETED' | 'REJECTED' | 'CANCELLED'`, not null)
- `pickupMode` (enum `'ASAP' | 'SCHEDULED'`, not null)
- `scheduledFor` (timestamptz, nullable — required when `pickupMode = 'SCHEDULED'`)
- `subtotalSantim` (integer, not null)
- `commissionModeSnapshot` (enum `'CUSTOMER_PAYS' | 'SPLIT' | 'CAFE_ABSORBS'`, not null)
- `customerFeeSantim` (integer, not null — `500`, `250`, or `0`)
- `cafeFeeSantim` (integer, not null — `0`, `250`, or `500`)
- `platformCommissionSantim` (integer, not null — `500`)
- `totalSantim` (integer, not null — `subtotalSantim + customerFeeSantim`)
- `basePrepMinutes` (integer, not null)
- `estimatedReadyAt` (timestamptz, nullable — computed at creation & recalculated on confirmation)
- `pickupCode` (text, not null — 6-char uppercase code)
- `qrToken` (text, unique, not null — HMAC-signed token)
- `customerNotes` (text, nullable)
- `rejectionReason` (text, nullable)
- `cancelReason` (text, nullable)
- `isCommissionBillable` (boolean, default `false`, not null)
- `settlementId` (uuid FK -> `daily_settlements.id`, nullable)
- `paymentExpiresAt` (timestamptz, not null — `createdAt + 15 min`)
- `confirmedAt`, `preparingAt`, `almostReadyAt`, `readyAt`, `completedAt` (timestamptz, nullable)
- `completedByUserId` (text FK -> `users.id`, nullable)
- `createdAt`, `updatedAt`

### `order_items` *(Immutable Snapshots)*
- `id` (uuid PK)
- `orderId` (uuid FK -> `orders.id` on delete cascade, not null)
- `menuItemId` (uuid FK -> `menu_items.id`, not null)
- `itemNameSnapshot` (text, not null)
- `unitPriceSantimSnapshot` (integer, not null)
- `prepMinutesSnapshot` (integer, not null)
- `quantity` (integer, not null)
- `lineTotalSantim` (integer, not null)

### `payment_proofs`
- `id` (uuid PK)
- `orderId` (uuid FK -> `orders.id` on delete cascade, not null)
- `cafeBankAccountId` (uuid FK -> `cafe_bank_accounts.id`, nullable)
- `screenshotKey` (text, not null — private S3 key)
- `transactionReference` (text, nullable)
- `submittedAt` (timestamptz, defaultNow, not null)
- `reviewedByUserId` (text FK -> `users.id`, nullable)
- `reviewedAt` (timestamptz, nullable)
- `reviewDecision` (enum `'PENDING' | 'APPROVED' | 'REJECTED'`, default `'PENDING'`, not null)
- `reviewNotes` (text, nullable)

### `daily_settlements`
- `id` (uuid PK)
- `cafeId` (uuid FK -> `cafes.id`, not null)
- `settlementDate` (text, not null — `YYYY-MM-DD` in `Africa/Addis_Ababa`, unique with `cafeId`)
- `billableOrderCount` (integer, not null)
- `totalCommissionSantim` (integer, not null — `billableOrderCount * 500`)
- `customerCollectedFeeSantim` (integer, not null — sum of `customerFeeSantim` for transparency)
- `cafeAbsorbedFeeSantim` (integer, not null — sum of `cafeFeeSantim` for transparency)
- `status` (enum `'PENDING' | 'PROOF_SUBMITTED' | 'SETTLED' | 'DISPUTED'`, default `'PENDING'`, not null)
- `proofScreenshotKey` (text, nullable)
- `transactionReference` (text, nullable)
- `submittedAt`, `verifiedAt` (timestamptz, nullable)
- `verifiedByUserId` (text FK -> `users.id`, nullable)
- `notes` (text, nullable)
- `createdAt`, `updatedAt`

---

## 6. Reviews & Notifications (`engagement.ts`)

### `reviews`
- `id` (uuid PK)
- `orderId` (uuid FK -> `orders.id`, not null)
- `menuItemId` (uuid FK -> `menu_items.id`, not null)
- `cafeId` (uuid FK -> `cafes.id`, not null)
- `customerId` (text FK -> `users.id`, not null)
- `rating` (integer, not null — `1..5`)
- `comment` (text, nullable)
- `isHidden` (boolean, default `false`, not null)
- `createdAt`, `updatedAt`
- Constraint: `UNIQUE (orderId, menuItemId)`

### `notifications`
- `id` (uuid PK)
- `userId` (text FK -> `users.id` on delete cascade, not null)
- `type` (text, not null)
- `title` (text, not null)
- `body` (text, not null)
- `entityType` (text, nullable — `'ORDER' | 'SETTLEMENT'`)
- `entityId` (text, nullable)
- `isRead` (boolean, default `false`, not null)
- `createdAt`

### `push_subscriptions`
- `id` (uuid PK)
- `userId` (text FK -> `users.id` on delete cascade, not null)
- `endpoint` (text, unique, not null)
- `p256dh` (text, not null)
- `auth` (text, not null)
- `createdAt`
