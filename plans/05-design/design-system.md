# Design System & UI Foundations — ontime.et

## 1. Existing Tokens & Component Baseline

Inspected directly in `packages/ui/src/styles/globals.css`, `apps/web/app/layout.tsx`, and `apps/web/components.json`:
- **Component System:** shadcn (`base-luma` style, `@base-ui/react`) inside `@workspace/ui`.
- **Icons:** `@hugeicons/react` + `@hugeicons/core-free-icons`.
- **Typography (already wired in `apps/web/app/layout.tsx`):**
  - Headings: `Raleway` (`--font-heading`)
  - Body / UI: `Roboto` (`--font-sans`)
  - Monospace (prices, order numbers, pickup codes, bank account numbers): `Geist_Mono` (`--font-mono`)
- **Theme Palette (already configured in `packages/ui/src/styles/globals.css`):**
  - Warm amber-orange `--primary` (`oklch(0.555 0.163 48.998)` light / `oklch(0.473 0.137 46.201)` dark) with clean neutral surfaces (`--background`, `--card`, `--border`) and rounded `--radius: 0.875rem`.
  - Light & dark modes supported via `next-themes` (`ThemeProvider`).

---

## 2. UI Design Principles for `ontime.et`

1. **Mobile-First for Campus Walking:** Students & teachers browse and show QR codes on their phones between classes; primary actions (Add to Cart, Checkout, Upload Proof, Show QR) sit within easy thumb reach, with sticky bottom bars on mobile.
2. **Speed & Clarity Over Fluff:**
   - Every food card communicates **Price (ETB)**, **Cafe Name**, **Wait Estimate (~X min)**, and **Star Rating** at a glance.
   - Bank account numbers, exact ETB totals, and pickup codes use `--font-mono` with one-tap **Copy** buttons to prevent transfer typos.
3. **Clear Status Semantics:**
   - Distinct, consistent status badges for order states (`AWAITING_PAYMENT` amber, `PAYMENT_SUBMITTED` blue, `CONFIRMED` / `PREPARING` indigo, `ALMOST_READY` pulsing orange, `READY` green, `COMPLETED` neutral, `REJECTED` / `CANCELLED` red).
4. **Operational Efficiency in `/cafe`:**
   - Cafe Admins work during lunch rush: high-contrast queue cards, instant audio/visual alerts for incoming payment proofs, one-click status advancement, and full-screen browser camera QR scanner.
5. **No Unnecessary Page Bloat:** Reuse `@workspace/ui` primitives (`Card`, `Badge`, `Tabs`, `Sheet`, `Drawer`, `Dialog`, `Table`, `Toast`, `Sidebar`) cleanly.
