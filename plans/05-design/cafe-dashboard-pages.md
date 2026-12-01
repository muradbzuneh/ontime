# Cafe Admin Dashboard Pages (`apps/web/app/cafe/*`)

Protected by role guard (`user.role === 'CAFE_ADMIN'`). When a Cafe Admin logs in via `/login`, they are routed straight to `/cafe`.

---

## Route Map

| Route | Purpose |
| --- | --- |
| `/cafe` | Live Operations Board: incoming payment verifications, active kitchen queue, scheduled upcoming orders, and quick serve actions |
| `/cafe/scan` | Full-screen browser camera QR scanner + manual 6-char pickup code entry to verify & complete orders |
| `/cafe/menu` | Food item CRUD: photo upload (S3), DB category selector, price (ETB), prep time (mins), availability toggle |
| `/cafe/settlements` | Nightly 10:00 PM EAT commission statements, itemized order counts, platform bank info, and settlement proof upload |
| `/cafe/settings` | Cafe profile completion (description, campus location, hours, logo/cover), kitchen capacity (`maxConcurrentOrders`), "Almost Ready" lead minutes, Open/Paused switch, and Bank / Telebirr account management |

---

## Key Operational UX Details

### 1. First-Login Setup Banner (`/cafe`)
- Newly provisioned cafes (`setupCompleted === false`) see a prominent checklist blocking `isAcceptingOrders = true` until they:
  1. Complete basic cafe profile & campus location + opening hours.
  2. Add **at least 1 active bank / mobile-money account**.
  3. Add **at least 1 active menu item**.

### 2. Live Operations Board (`/cafe`)
Organized for fast rush-hour triage with real-time Socket.IO updates + optional sound chime:
- **Column / Tab 1 — Verify Payment (`PAYMENT_SUBMITTED`):**
  - Shows customer name & phone, ordered items, exact expected `ETB` total, transaction ref, and clickable **Payment Screenshot** lightbox.
  - One-click **Confirm Payment** (starts cooking/queue) or **Reject** (preset reason picker + custom note).
- **Column / Tab 2 — Active Queue & Kitchen (`CONFIRMED`, `PREPARING`, `ALMOST_READY`):**
  - Sorted by `estimatedReadyAt` / queue order.
  - Buttons to advance: **Start Cooking** -> **Almost Ready (5 min)** -> **Mark Ready**.
  - Separate **"Scheduled for Later"** strip showing target pickup time and **"Start Cooking By HH:MM"** alert!
- **Column / Tab 3 — Ready for Pickup (`READY`):**
  - Shows order number, customer name, and 6-char `pickupCode`.
  - Supports **Scan QR** button OR direct **Mark Served** button right on the card (for when the admin verifies visually at the counter).

### 3. QR Camera Scanner (`/cafe/scan`)
- Uses browser `getUserMedia` camera stream (e.g. `html5-qrcode` or `@zxing/browser`) to scan customer QR codes in real time, plus an instant text input for typing the 6-char `pickupCode`.
- Displays a clear green verification card (customer name, items, PAID badge) and confirms completion.

### 4. Nightly Commission Settlements (`/cafe/settlements`)
- Displays the cafe's current `commissionMode` (`Customer Pays 5 ETB` / `50-50 Split` / `Cafe Absorbs 5 ETB`) cleanly.
- Lists each nightly 10:00 PM EAT statement: Date, Billable Orders, Total Owed (`orders * 5.00 ETB`), Status (`PENDING`, `PROOF_SUBMITTED`, `SETTLED`), and a **Pay & Upload Proof** drawer showing `ontime.et`'s bank/Telebirr accounts.
