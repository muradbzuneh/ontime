# User Flows — ontime.et

## 1. Public Browsing & Cross-Cafe Comparison (Guest or Customer)

1. User lands on `/` (Public Food Discovery).
2. Sees search bar, DB-backed category pills (e.g., *Breakfast*, *Traditional*, *Sandwiches & Burgers*, *Hot Drinks*, *Juices*), campus filter, and sort options (*Lowest Price*, *Highest Rated*, *Fastest Prep*, *Most Popular*).
3. Each food card displays:
   - Food photo, title, category badge
   - Cafe name & current open/closed status
   - Price in `ETB` + **effective fee hint** (or base price cleanly shown)
   - Estimated prep time (e.g., `~12 min`) + current cafe queue badge (e.g., `2 orders ahead`)
   - Average star rating + review count (e.g., `4.8 (34)`)
   - Quick actions: **Add to Cart** & **Compare**.
4. Clicking **Compare** (or searching a dish like `"Chechebsa"`) opens a side-by-side comparison drawer/page (`/compare`) comparing matching items across the 3 cafes on: price, prep time, current queue wait, star rating, and top customer feedback snippets.
5. Clicking a food item opens its detail view with full description, prep estimate, cafe info, and verified customer reviews.

---

## 2. Authentication & First-Time Customer Onboarding

1. Guest clicks **Sign In** or tries to proceed to checkout.
2. Chooses **Continue with Google** or **Email OTP** (enters email -> receives 6-digit OTP -> enters code; no password needed).
3. Better Auth creates/loads the user session (`role = CUSTOMER`).
4. If `onboardingCompleted === false`, middleware/guard routes customer to `/onboarding`:
   - Select **Student** or **Teacher**
   - Enter **Phone Number**
   - Confirm **Campus** + **Department** (optional for teachers/staff or free text)
   - Optional **University ID**
   - Select **How did you hear about ontime.et?** (for analytics)
5. Submits onboarding -> redirected back to previous page or checkout.

---

## 3. Single-Cafe Cart, Pickup Timing & Checkout

1. Customer adds food items to cart (stored in client state synced with localStorage / optional draft).
2. **Single-Cafe Enforcement:**
   - If the cart already contains items from Cafe A and the customer adds an item from Cafe B, show a confirmation dialog: *"Your cart has items from [Cafe A]. Clear cart and start an order from [Cafe B]?"*
3. Customer clicks **Checkout** (`/checkout`):
   - **Pickup Timing Selector:**
     - `ASAP` — kitchen starts immediately after payment confirmation; shows estimated ready time based on item prep + current queue.
     - `SCHEDULED` — customer picks a target pickup time today (e.g., `12:30 PM`, minimum `now + itemPrepTime + buffer`, within cafe opening hours).
   - **Price Breakdown:**
     - Items subtotal (`ETB`)
     - Platform service fee (based on cafe's commission mode: `+5.00 ETB`, `+2.50 ETB`, or `0.00 ETB` — always clearly labeled!)
     - **Total to Pay (`ETB`)**
   - **Order Notes:** optional instructions (e.g., *"no chili / less sugar"*).
4. Customer clicks **Place Order**:
   - Backend validates all items belong to the same cafe, are currently available, re-calculates totals from DB prices, snapshots items, creates order in `AWAITING_PAYMENT`, and generates the order's `pickupCode` + `qrToken`.

---

## 4. Manual Mobile Banking Payment & Proof Submission

1. Immediately after placing the order, customer sees the **Payment Instructions** screen (`/orders/[id]/pay`):
   - Exact **Total Amount** to transfer (`ETB`) with one-tap copy button.
   - Ordered cafe's active bank/mobile-money accounts (e.g., *CBE — 1000123456789 (Abebe Cafe)*, *Telebirr — 0911223344*).
   - Countdown timer (e.g., 15 minutes to submit proof before unpaid order auto-expires).
2. Customer transfers money externally in their Telebirr / CBE / mobile banking app.
3. Customer uploads the **payment screenshot** (direct presigned upload to S3/MinIO) and optionally enters the **Transaction Reference / FT Number**.
4. Customer clicks **Submit Payment Proof**:
   - Order transitions to `PAYMENT_SUBMITTED`.
   - Cafe Admin receives an instant Socket.IO + audio/visual alert in their dashboard.

---

## 5. Cafe Payment Verification, Kitchen Queue & "Almost Ready" Notification

1. **Verification:** Cafe Admin opens the `PAYMENT_SUBMITTED` card, views the screenshot + transaction reference + expected total, checks their mobile banking SMS/app, and clicks:
   - **Confirm Payment** -> Order becomes `CONFIRMED` (`isCommissionBillable = true`), enters the queue, and recalculates live ETA.
   - **Reject Payment** (with reason, e.g., *"Screenshot unreadable"* or *"Amount mismatch"*) -> Order becomes `REJECTED` (`isCommissionBillable = false`), customer is notified immediately and can re-order or upload new proof if allowed.
2. **Kitchen Preparation:**
   - For `ASAP` orders: Cafe Admin moves `CONFIRMED` -> `PREPARING`.
   - For `SCHEDULED` orders: Dashboard highlights **"Start cooking at HH:MM"** (`scheduledFor - maxPrepTime`) so the kitchen starts on time!
3. **Almost Ready & Ready Alerts:**
   - Either when Cafe Admin clicks **Almost Ready** (`ALMOST_READY`) OR automatically when remaining ETA reaches the configured lead threshold (e.g., **5 minutes before ready**), customer receives an **in-app Socket.IO + Web Push notification**: *"Your order #A4F2 at [Cafe] is almost ready! Head over soon."*
   - When finished, Cafe Admin clicks **Mark Ready** (`READY`) -> customer gets notified *"Your food is ready for pickup! Show your QR code at the counter."*

---

## 6. Pickup Verification (QR Scan or Dashboard) & Verified Review

1. Customer walks up to the cafe pickup counter and opens `/orders/[id]` showing their **QR Code** and **6-character code** (e.g. `ONT-482K`).
2. **Two supported completion paths:**
   - **Path A (QR Scan):** Cafe Admin opens the **QR Scanner** in `/cafe/scan`, scans the customer's screen with the device camera -> verifies order details & paid status -> marks order `COMPLETED`.
   - **Path B (Dashboard Serve):** If the camera isn't used or the customer gives their code/name at the counter, Cafe Admin verifies the code visually and clicks **Mark Served / Completed** directly on the dashboard -> marks order `COMPLETED`.
3. Once `COMPLETED`, the customer is prompted to leave a **1–5 star rating and comment** on the food item(s) they ordered, updating the public item rating & comparison stats.

---

## 7. Nightly 10:00 PM EAT Commission Settlement Flow

1. Every night at **22:00 (10:00 PM) Africa/Addis_Ababa (UTC+3)**, the API cron job aggregates all billable orders (`isCommissionBillable = true`) for that calendar day (`00:00:00` to `21:59:59` EAT, or any un-settled billable orders up to cutoff) per cafe.
2. For each cafe with `billableOrderCount > 0`, the system creates a `daily_settlements` record (`totalCommissionDue = billableOrderCount * 500` santim = `5.00 ETB * count`, status `PENDING`).
3. Cafe Admin views their **Settlements** tab (`/cafe/settlements`), sees the exact itemized order count, total commission due, and `ontime.et` platform bank/Telebirr details.
4. Cafe Admin transfers the nightly amount and uploads settlement payment proof -> status becomes `PROOF_SUBMITTED`.
5. `SUPER_ADMIN` verifies via API (`PATCH /api/admin/settlements/:id/verify`) -> status becomes `SETTLED` (or `DISPUTED` if mismatched).
