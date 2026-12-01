# Product Overview — ontime.et

## 1. Problem Statement

On university campuses in Ethiopia, students and teachers face severe bottlenecks during break and lunch hours at campus cafes:
- Walking to a cafe, ordering at the counter, and waiting **20 to 60 minutes** in crowded queues eats directly into lecture and work schedules.
- Customers have no visibility into current kitchen backlog, food availability, or price/quality differences across nearby campus cafes.
- Cafes struggle with unpredictable rush bursts, manual order chaos, and miscommunication over when food will actually be ready.

## 2. Solution: `ontime.et`

`ontime.et` is a **university cafe food pre-ordering and pickup platform** launching first as a mobile-first web application (`apps/web`), with an API-first architecture designed to power a native mobile app in the future.

### Core Value Proposition
1. **For Students & Teachers (Customers):**
   - Browse food across all partnered campus cafes without creating an account first.
   - Compare prices, preparation times, photos, and **verified star ratings/reviews** across cafes.
   - Pre-order for **ASAP** or a **scheduled pickup time** (e.g., 2 hours later before a break).
   - Pay directly to the cafe using familiar Ethiopian mobile banking / bank transfers (CBE, Telebirr, Awash, Abyssinia, etc.).
   - Receive live queue-adjusted **ETA updates** and an **"almost ready" alert** so they arrive right as their food finishes cooking.
   - Pick up effortlessly using a **QR code** (or 6-character code).

2. **For Partnered Cafes (Cafe Admins):**
   - Receive pre-paid orders before rush hours, reducing counter crowding.
   - Know **when** to start cooking scheduled orders vs ASAP queue orders.
   - Verify incoming mobile banking proofs in one click.
   - Manage menu items, photos, availability, and per-item estimated preparation times.
   - Verify customer pickup via browser camera QR scan or one-click "Mark Served" on the dashboard.
   - View a transparent daily order & commission statement generated every night at **10:00 PM EAT**.

3. **For the Platform (`ontime.et`):**
   - Asset-light marketplace model: customer payments go directly to the cafe's bank account (no payment-gateway escrow complexity at launch).
   - Transparent **5.00 ETB per-order commission**, flexible per cafe across 3 split modes, settled cleanly once per night.

## 3. Launch Scope vs. Future Roadmap

### Initial Launch (Phase 1 / MVP)
- **1 University Campus**, starting with **3 partnered cafes**.
- **Web App (`apps/web`)**: Public food catalog & comparison, Customer auth + onboarding, cart/checkout, manual payment proof upload, live order tracker & QR code, verified reviews, and Cafe Admin dashboard.
- **Backend API (`apps/api`)**: Express + Better Auth + Drizzle/Postgres + Socket.IO + S3 uploads + 10:00 PM EAT settlement cron, including `SUPER_ADMIN` API endpoints.

### Planned Future Extensions (Out of MVP Scope)
- **Dedicated Admin Web App (`apps/admin`)**: Standalone Next.js app outside `apps/web` for Super Admin UI (consuming the already-built `SUPER_ADMIN` API endpoints).
- **Mobile App**: React Native / Expo app for students, teachers, and cafe staff using the same Express REST + Socket.IO + Better Auth APIs.
- **Automated Payment Gateways**: Direct Chapa / Telebirr / CBE Birr API verification alongside or replacing manual screenshots.
- **Multi-Campus Expansion**: Onboarding additional Ethiopian universities (already supported in the `campuses` data model).
- **Delivery Logistics**: Currently pickup-only; delivery is explicitly out of scope for MVP.
