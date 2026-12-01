# Customer & Public Pages (`apps/web`)

## Route Map

| Route | Auth Required | Purpose |
| --- | --- | --- |
| `/` | Public | Food catalog across all cafes, search, DB category filter, sort, Add to Cart & Compare |
| `/compare` | Public | Side-by-side comparison of matching or selected food items across cafes |
| `/cafes/[slug]` | Public | Single cafe storefront: location, hours, live queue wait, and cafe menu |
| `/items/[id]` | Public | Food item detail: large photo, prep estimate, cafe info, and verified customer reviews |
| `/login` | Public | Better Auth sign-in (Google OAuth + Email OTP for customers; Partner Cafe login toggle) |
| `/onboarding` | `CUSTOMER` | One-time stats & contact form (`STUDENT`/`TEACHER`, phone, campus, department, referral) |
| `/checkout` | `CUSTOMER` (Onboarded) | Cart review, ASAP vs Scheduled pickup selector, ETB + fee breakdown, Place Order |
| `/orders/[id]/pay` | `CUSTOMER` | Cafe bank details with Copy buttons, 15-min countdown, S3 payment proof upload + ref ID |
| `/orders` | `CUSTOMER` | Active & past orders list |
| `/orders/[id]` | `CUSTOMER` | Live Socket.IO order tracker, queue position, ETA countdown, QR Code + 6-char pickup code, and post-completion Review prompt |
| `/notifications` | `CUSTOMER` | Notification history + Web Push opt-in banner |
| `/profile` | `CUSTOMER` | Editable student/teacher profile & sign out |

---

## Key UX Details

### 1. Public Catalog (`/`) & Comparison (`/compare`)
- **Top Bar:** Search input (*"Search chechebsa, burger, coffee..."*), Campus badge, Cart button with item count, Notification bell, Account menu.
- **Category Strip:** Horizontally scrollable DB categories (`All`, `Breakfast`, `Traditional`, `Fast Food`, `Hot Drinks`, etc.).
- **Compare Tray:** Clicking **"Compare"** on 2–4 items pins a sticky bottom bar (*"Compare 2 items"*) linking to `/compare?ids=...`, OR searching a dish name offers *"Compare across 3 cafes"* directly.
- **Comparison Table/Cards:** Side-by-side columns showing Photo, Cafe, Price (`ETB`), Est. Wait (`prep + current queue`), Star Rating (`4.8 ★ (29)`), Availability, and top verified review quotes.

### 2. Single-Cafe Cart Drawer
- Slide-over drawer (`Sheet` on desktop, bottom `Drawer` on mobile) showing active cafe header, item quantities, subtotal, and estimated commission fee hint for that cafe.
- If user clicks **Add** on an item from a different cafe, prompt with a clear `AlertDialog` before replacing cart items.

### 3. Checkout & Manual Payment Flow
- **Pickup Timing Card:** Toggle between **ASAP** (shows live calculated ready time) and **Schedule for Later** (time picker for today within cafe opening hours).
- **Fee Transparency:** Clearly separates `Food Subtotal`, `ontime.et Service Fee` (`5.00 ETB` / `2.50 ETB` / `0.00 ETB (Covered by Cafe)`), and `Total to Pay`.
- **Payment Screen (`/orders/[id]/pay`):** Displays cafe's active bank/Telebirr rows with copyable account numbers, drag/tap image upload for screenshot (direct S3 presigned PUT), optional transaction ref input, and instant transition to live tracking once submitted.

### 4. Live Order Tracker & QR Screen (`/orders/[id]`)
- Progress stepper (`Payment Submitted` -> `Confirmed` -> `Preparing` -> `Almost Ready` -> `Ready` -> `Picked Up`).
- Prominent **QR Code** card + bold monospace **6-char Pickup Code** (`ONT-XXXX`) for quick scanning at the counter.
- Web Push opt-in card (*"Enable alerts so we notify you 5 minutes before your food is ready"*).
- Once `COMPLETED`, inline **Rate Your Food** star selector & review form per ordered item.
