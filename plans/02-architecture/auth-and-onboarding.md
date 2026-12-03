# Authentication & Onboarding Architecture — ontime.et

## 1. Why Better Auth on `apps/api`

- **Single Auth Authority:** Hosting Better Auth directly on Express (`apps/api`) keeps session validation, Drizzle Postgres storage, OAuth callbacks, and future **mobile app** authentication (`bearer` plugin) in one unified place without splitting auth state between Next.js and Express.
- **Cross-Origin / Subdomain Cookies:** In local dev (`localhost:3000` web, `localhost:4000` api) and production (`ontime.et` + `api.ontime.et`), Better Auth issues HTTP-only session cookies scoped to `.ontime.et` (and configured `trustedOrigins` for `http://localhost:3000`). Next.js Server Components forward incoming `cookie` headers when fetching `apps/api` or read session via `auth.api.getSession()`.

---

## 2. Better Auth Plugins & Methods

| Actor | Auth Method | Better Auth Mechanism | Notes |
| --- | --- | --- | --- |
| `CUSTOMER` | **Email + Password** | `emailAndPassword` (`disableSignUp: false`) | Public self-signup/sign-in with scrypt password hashing; `role` remains locked to `CUSTOMER` (`input: false`) |
| `CUSTOMER` | **Google OAuth** | `socialProviders.google` | Zero-password sign-in/up for students & teachers |
| `CUSTOMER` | **Email OTP** | `emailOTP` plugin (6-digit code) | Passwordless email login/signup via SMTP / Resend |
| `CAFE_ADMIN` | **Email + Password** or **Email OTP** | `emailAndPassword` + `emailOTP` | Super Admin creates `CAFE_ADMIN` accounts via `auth.api` / admin service; public signup only assigns `CUSTOMER` |
| `SUPER_ADMIN` | **Email + Password** / **Email OTP** | Seeded account (`role = 'SUPER_ADMIN'`) | API-only for MVP |
| *(Future Mobile)* | **Bearer Token** | `bearer()` plugin | Seamless transition when building React Native / Expo app |

### Crucial Better Auth Guardrail
- Configure `user.additionalFields` in Better Auth:
  - `role`: `{ type: "string", defaultValue: "CUSTOMER", input: false }` (`input: false` ensures clients can NEVER pass `role` on signup/update!)
  - `onboardingCompleted`: `{ type: "boolean", defaultValue: false, input: false }`
  - `cafeId`: `{ type: "string", required: false, input: false }`

---

## 3. Express Integration Order

In `apps/api/src/app.ts`:
1. Configure `cors({ origin: env.CORS_ORIGINS, credentials: true })`.
2. Mount Better Auth handler **before** `express.json()`:
   ```ts
   app.all("/api/auth/*splat", toNodeHandler(auth));
   ```
3. Mount `express.json()` and `cookieParser()`.
4. Attach `requireAuth`, `requireRole(...)`, and `requireOnboardedCustomer` middleware to `/api/v1/*` routes.

---

## 4. Login & Post-Login Routing Flow (`apps/web`)

1. **Shared `/login` Page:**
   - Displays **Continue with Google** and **Sign in with Email OTP** prominently for students & teachers.
   - Includes a subtle **"Partner Cafe Login"** toggle/tab (Email + Password or Email OTP) so provisioned Cafe Admins can log in with their credentials.
2. **Post-Login Redirect Logic:**
   - Fetch `/api/auth/get-session` (or `/api/v1/me`):
   - If `user.role === 'CAFE_ADMIN'` -> redirect straight to **`/cafe`** (if `cafe.setupCompleted === false`, `/cafe` shows the setup checklist/wizard).
   - If `user.role === 'CUSTOMER'` and `user.onboardingCompleted === false` -> redirect to **`/onboarding`**.
   - If `user.role === 'CUSTOMER'` and `user.onboardingCompleted === true` -> redirect to `callbackUrl` (e.g., `/checkout` or `/`).

---

## 5. Customer Onboarding Step (`/onboarding`)

Collected once after first signup to enrich analytics and campus operations:
- **User Type (`userType`):** `STUDENT` | `TEACHER` (required)
- **Phone Number (`phoneNumber`):** Validated Ethiopian mobile number (`+251[79]\d{8}` or `0[79]\d{8}` normalized to E.164 `+251...`) — required so cafes can call in rare order emergencies
- **Campus (`campusId`):** Selected from active DB campuses (pre-selected if only 1 campus exists)
- **Department (`department`):** Optional/recommended text or campus department list
- **University ID (`universityIdNumber`):** Optional
- **How did you hear about us (`referralSource`):** e.g., `FRIEND`, `POSTER_CAMPUS`, `SOCIAL_MEDIA`, `CAFE_BANNER`, `OTHER` (for stats!)

Submitting `POST /api/v1/customers/onboarding`:
- Upserts `customer_profiles` inside a transaction.
- Sets `users.onboardingCompleted = true`.
- Unlocks checkout and order placement.
