# Roles & Permissions — ontime.et

## 1. Actor Model

`ontime.et` has **3 system roles** enforced by the Express API (`apps/api`), while `apps/web` exposes interfaces for **2 active user-facing roles** (`CUSTOMER` and `CAFE_ADMIN`):

| Role | Enum Value | How Account is Created | UI Surface in MVP |
| --- | --- | --- | --- |
| **Customer** | `CUSTOMER` | Public self-signup on `apps/web` via Google OAuth or Email OTP | `apps/web` (Public catalog, Checkout, Orders, Profile) |
| **Cafe Admin** | `CAFE_ADMIN` | Provisioned by `SUPER_ADMIN` via API (basic email + password / OTP) | `apps/web` (`/cafe/*` Dashboard — auto-redirected on login) |
| **Super Admin** | `SUPER_ADMIN` | Seeded / CLI / API-managed platform operator | **API-only in MVP** (dedicated `apps/admin` Next.js app planned separately) |

> **Critical Rule:** Public signup (`apps/web`) MUST ALWAYS assign `role = 'CUSTOMER'`. A user can never self-select `CAFE_ADMIN` or `SUPER_ADMIN` during registration or profile updates.

---

## 2. Provisioning & Auto-Routing Rules

1. **Customer Signup & Onboarding:**
   - Any visitor can browse `/` (food listings), `/compare`, and `/cafes/[slug]` without logging in.
   - Clicking "Sign In" opens Google OAuth or Email OTP login.
   - First-time customers are redirected to `/onboarding` to record:
     - `userType`: `STUDENT` or `TEACHER`
     - `phoneNumber` (Ethiopian format, e.g., `+2519...` / `09...` / `07...`)
     - `campusId` (defaults to initial university)
     - `department` (optional or text/select)
     - `universityIdNumber` (optional)
     - `referralSource` (how they heard about `ontime.et`, for growth analytics)
   - Customers must complete onboarding before placing an order.

2. **Cafe Admin Login & Setup:**
   - `SUPER_ADMIN` calls `POST /api/admin/cafes` to create the cafe shell (`name`, `campusId`, `commissionMode`) and a basic `CAFE_ADMIN` user linked to that `cafeId`.
   - When that user signs in on `apps/web`'s shared `/login` page, the app checks `session.user.role === 'CAFE_ADMIN'` and routes them straight to `/cafe`.
   - If `cafe.setupCompleted === false`, `/cafe` prompts them to complete their profile (description, location on campus, opening hours, logo/cover, concurrent kitchen capacity, and **at least one active bank/mobile-money account**) before opening for customer orders.

---

## 3. Capability & Permission Matrix

| Capability | Guest | `CUSTOMER` | `CAFE_ADMIN` | `SUPER_ADMIN` |
| --- | :---: | :---: | :---: | :---: |
| Browse public food listings, categories, reviews & cross-cafe comparison | Yes | Yes | Yes | Yes |
| Sign up / sign in via Google OAuth or Email OTP | Yes | Yes | — | — |
| Complete / update customer onboarding & profile | No | Own only | — | Read |
| Add to cart, place order, upload payment proof | No | Own only | No | No |
| Cancel own order (only before `PREPARING`) | No | Own only | No | Override |
| View live order ETA, QR code, and notifications | No | Own only | Assigned cafe | All |
| Submit food rating & review (only for `COMPLETED` order items) | No | Own only | No | Moderate/Hide |
| Edit assigned cafe profile, hours, bank accounts & kitchen capacity | No | No | Assigned cafe | Any cafe |
| CRUD menu items, photos, prices, prep times & availability | No | No | Assigned cafe | Any cafe |
| Verify/reject customer payment proofs | No | No | Assigned cafe | Audit |
| Update order status (`PREPARING`, `ALMOST_READY`, `READY`, `COMPLETED`) | No | No | Assigned cafe | Audit |
| Scan customer QR code / mark order served | No | No | Assigned cafe | No |
| View own daily 10 PM settlement ledger & upload settlement proof | No | No | Assigned cafe | All cafes |
| Create cafes & provision `CAFE_ADMIN` accounts | No | No | No | Yes |
| Set/change a cafe's 5 ETB commission mode | No | No | No | Yes |
| CRUD DB-backed food categories | No | No | No | Yes |
| Verify cafe nightly settlement payments (`SETTLED`) | No | No | No | Yes |

---

## 4. Tenant & Ownership Isolation Rules

- Every `CAFE_ADMIN` endpoint MUST assert `user.cafeId === targetResource.cafeId`. A Cafe Admin from Cafe A must receive `403 Forbidden` if requesting or mutating orders, menu items, bank accounts, or settlements belonging to Cafe B.
- Every `CUSTOMER` endpoint MUST assert `user.id === resource.customerId`.
- All authorization checks live in Express middleware and service guards — never rely solely on Next.js client/route hiding.
