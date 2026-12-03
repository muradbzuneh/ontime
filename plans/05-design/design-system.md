# Design System & UI Foundations — ontime.et

## 1. Existing Tokens & Component Baseline

Defined in [globals.css](file:///C:/Users/CODE/Workspaces/Startup/ontime/packages/ui/src/styles/globals.css), [layout.tsx](file:///C:/Users/CODE/Workspaces/Startup/ontime/apps/web/app/layout.tsx), and [components.json](file:///C:/Users/CODE/Workspaces/Startup/ontime/apps/web/components.json):
- **Component System:** shadcn (`base-luma` style, `@base-ui/react`) inside `@workspace/ui`, customized with the `ontime.et` tactile marketplace layer.
- **Icons:** `@hugeicons/react` + `@hugeicons/core-free-icons`.
- **Typography (wired in `apps/web/app/layout.tsx`):**
  - Headings: `Raleway` (`--font-heading`) with tight `-0.03em` tracking and lining tabular `.numeral` styling.
  - Body / UI: `Roboto` (`--font-sans`)
  - Monospace (prices, order numbers, pickup codes, bank account numbers): `Geist_Mono` (`--font-mono`)
- **Theme Palette (`packages/ui/src/styles/globals.css`):**
  - **Brand Amber-Orange:** `--primary` (`oklch(0.555 0.163 48.998)` light / `oklch(0.625 0.175 52)` dark), `--brand-bright`, `--brand-deep`, `--brand-soft`, `--gradient-brand`, and `--shadow-glow`.
  - **Paper & Surface Contrast:** Soft warm paper canvas (`--background`) paired with crisp elevated cards (`--card`, `--radius-card: 1.75rem`, `--radius-inner: 1.25rem`, `--shadow-card`, `--shadow-lift`), recessed `--wash` tiles, and high-contrast `--obsidian` / `--ink-surface` spotlight blocks.
  - **Semantic Status Tokens:** `--success` / `--success-soft`, `--warning` / `--warning-soft`, `--info` / `--info-soft`, `--destructive` / `--destructive-soft`.
  - Default theme is locked to light mode via `next-themes` (`forcedTheme="light"`).

---

## 2. Custom Design System Primitives (`@workspace/ui`)

- `Button` (`variant`: `brand`, `default`, `ink`, `white`, `soft`, `secondary`, `outline`, `ghost`, `destructive`, `link`) — pill controls with subtle lift and warm orange focus rings.
- `Card` (`variant`: `default`, `interactive`, `dark`, `brand`, `tile`) — borderless squircle containers with layered elevation.
- `Badge` & `OrderStatusBadge` — semantic pills for all 9 order states (`AWAITING_PAYMENT` through `COMPLETED` / `REJECTED` / `CANCELLED`, with pulsing dot on `ALMOST_READY`).
- `PriceTag` & `formatEtbAmount` — integer `santim` to `ETB` formatting with lining tabular numerals.
- `RatingChip` & `RatingStars` — compact score pills (`★ 4.8`) and 5-star review bars.
- `FoodImage` & `FoodArtwork` — deterministic warm gradient artwork fallback when a dish photo is not uploaded yet.
- `SectionHeader` — editorial eyebrow + display title + circular action trigger.
- `Tabs` (`variant`: `segmented`, `default`, `line`) — floating pill navigation and tab bars.

---

## 3. UI Design Principles for `ontime.et`

1. **Mobile-First for Campus Walking:** Students & teachers browse and show QR codes on their phones between classes; primary actions (Add to Tray, Checkout, Upload Proof, Show QR) sit within easy thumb reach, with sticky bottom bars on mobile.
2. **Speed & Clarity Over Fluff:**
   - Every food card communicates **Price (ETB)**, **Cafe Name**, **Wait Estimate (~X min)**, and **Star Rating** at a glance.
   - Bank account numbers, exact ETB totals, and pickup codes use `--font-mono` with one-tap **Copy** buttons to prevent transfer typos.
3. **Operational Efficiency in `/cafe`:**
   - Cafe Admins work during lunch rush: high-contrast queue cards, instant audio/visual alerts for incoming payment proofs, one-click status advancement, and full-screen browser camera QR scanner.
