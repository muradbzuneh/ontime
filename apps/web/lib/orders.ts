import {
  PAYMENT_EXPIRY_MINUTES,
  TIMEZONE_ADDIS_ABABA,
  calculateCommissionSplit,
  calculateOrderEta,
  type CommissionMode,
  type OrderStatus,
  type PickupMode,
} from "@workspace/shared"
import type { FoodCardItem } from "@/lib/ui-sample-data"
import { SAMPLE_CAFES, SAMPLE_FOODS } from "@/lib/ui-sample-data"

export interface CafeBankAccountInfo {
  id: string
  cafeId: string
  providerName: string
  shortBadge: string
  accountHolderName: string
  accountNumberOrPhone: string
  instructions: string
}

export interface OrderLineItem {
  menuItemId: string
  title: string
  imageUrl?: string
  categorySlug: string
  unitPriceSantim: number
  prepMinutes: number
  quantity: number
  lineTotalSantim: number
}

export interface OrderPaymentProof {
  cafeBankAccountId: string
  providerName: string
  accountNumberOrPhone: string
  transactionReference: string
  screenshotDataUrl: string
  submittedAt: string
  verifiedAt?: string
  verifiedByLabel?: string
}

export interface OrderItemReview {
  menuItemId: string
  rating: number
  comment: string
  submittedAt: string
}

export interface CustomerOrder {
  id: string
  orderNumber: string
  cafeId: string
  cafeSlug: string
  cafeName: string
  campusLocation: string
  status: OrderStatus
  pickupMode: PickupMode
  scheduledFor?: string
  scheduledTimeLabel?: string
  customerName: string
  customerPhone: string
  customerNotes?: string
  items: OrderLineItem[]
  subtotalSantim: number
  commissionModeSnapshot: CommissionMode
  customerFeeSantim: number
  cafeFeeSantim: number
  platformCommissionSantim: number
  totalSantim: number
  isCommissionBillable: boolean
  basePrepMinutes: number
  queueDelayMinutes: number
  queuePosition: number
  estimatedReadyAt: string
  pickupCode: string
  qrToken: string
  paymentExpiresAt: string
  createdAt: string
  confirmedAt?: string
  preparingAt?: string
  almostReadyAt?: string
  readyAt?: string
  completedAt?: string
  rejectionReason?: string
  cancelReason?: string
  paymentProof?: OrderPaymentProof
  reviews: OrderItemReview[]
}

export const CAFE_BANK_ACCOUNTS: Record<string, CafeBankAccountInfo[]> = {
  "cafe-lounge": [
    {
      id: "bank-lounge-telebirr",
      cafeId: "cafe-lounge",
      providerName: "Telebirr Merchant",
      shortBadge: "Telebirr",
      accountHolderName: "Student Lounge Cafe",
      accountNumberOrPhone: "0911223344",
      instructions:
        "Open Telebirr -> Pay Merchant or Send Money -> include your pickup code in remarks.",
    },
    {
      id: "bank-lounge-cbe",
      cafeId: "cafe-lounge",
      providerName: "Commercial Bank of Ethiopia (CBE)",
      shortBadge: "CBE",
      accountHolderName: "Student Lounge Cafe",
      accountNumberOrPhone: "1000123456789",
      instructions:
        "Use CBE Birr or CBE Mobile app and copy the FT reference number from your SMS.",
    },
  ],
  "cafe-tech": [
    {
      id: "bank-tech-telebirr",
      cafeId: "cafe-tech",
      providerName: "Telebirr",
      shortBadge: "Telebirr",
      accountHolderName: "Engineering Terrace Cafe",
      accountNumberOrPhone: "0922334455",
      instructions:
        "Transfer the exact total shown above and screenshot your Telebirr confirmation.",
    },
    {
      id: "bank-tech-cbe",
      cafeId: "cafe-tech",
      providerName: "Commercial Bank of Ethiopia (CBE)",
      shortBadge: "CBE",
      accountHolderName: "Engineering Terrace Cafe",
      accountNumberOrPhone: "1000987654321",
      instructions:
        "Include your pickup code in the CBE transfer narrative for faster verification.",
    },
  ],
  "cafe-library": [
    {
      id: "bank-library-telebirr",
      cafeId: "cafe-library",
      providerName: "Telebirr",
      shortBadge: "Telebirr",
      accountHolderName: "Central Library Bistro",
      accountNumberOrPhone: "0933445566",
      instructions:
        "Zero service fee at Central Library Bistro — transfer the exact dish subtotal.",
    },
    {
      id: "bank-library-abyssinia",
      cafeId: "cafe-library",
      providerName: "Bank of Abyssinia (BoA)",
      shortBadge: "BoA",
      accountHolderName: "Central Library Bistro",
      accountNumberOrPhone: "984210567",
      instructions:
        "Copy the BoA transaction reference (FT/TT number) after transfer.",
    },
  ],
}

export function getCafeBankAccounts(cafeId: string): CafeBankAccountInfo[] {
  return (
    CAFE_BANK_ACCOUNTS[cafeId] ??
    CAFE_BANK_ACCOUNTS["cafe-lounge"]!
  )
}

export function formatEatTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE_ADDIS_ABABA,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date)
}

export function formatEatDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE_ADDIS_ABABA,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date)
}

export interface ScheduledSlotOption {
  value: string // HH:mm
  label: string // e.g. "12:30 PM EAT"
  iso: string
}

/**
 * Generates realistic scheduled pickup slots in Africa/Addis_Ababa (UTC+3)
 * starting at least basePrepMinutes + 10 minutes from now through 19:30 EAT.
 */
export function buildScheduledPickupSlots(
  basePrepMinutes: number,
  now: Date = new Date()
): ScheduledSlotOption[] {
  const minReadyMs = now.getTime() + (basePrepMinutes + 10) * 60_000
  const slots: ScheduledSlotOption[] = []

  // Round up to next 15-minute boundary
  const rounded = new Date(minReadyMs)
  const mins = rounded.getMinutes()
  const addMins = (15 - (mins % 15)) % 15
  rounded.setMinutes(mins + addMins, 0, 0)

  for (let i = 0; i < 10; i++) {
    const slotDate = new Date(rounded.getTime() + i * 15 * 60_000)
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: TIMEZONE_ADDIS_ABABA,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(slotDate)
    const hour = parts.find((p) => p.type === "hour")?.value ?? "12"
    const minute = parts.find((p) => p.type === "minute")?.value ?? "00"
    const hhmm = `${hour}:${minute}`

    const hourNum = Number(hour)
    if (hourNum >= 20 || hourNum < 7) {
      continue
    }

    slots.push({
      value: hhmm,
      label: `${formatEatTime(slotDate)} EAT`,
      iso: slotDate.toISOString(),
    })
  }

  return slots
}

export function generateSampleReceiptDataUrl(params: {
  providerName: string
  accountNumber: string
  amountEtb: string
  reference: string
  cafeName: string
}): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="560" viewBox="0 0 440 560">
  <rect width="440" height="560" rx="24" fill="#F8F6F2"/>
  <rect x="24" y="24" width="392" height="512" rx="20" fill="#FFFFFF" stroke="#EAE4DC"/>
  <circle cx="220" cy="86" r="28" fill="#E8F7EE"/>
  <path d="M208 86l8 8 16-16" fill="none" stroke="#1E9E5A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="220" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#1A1816">Transfer Successful</text>
  <text x="220" y="162" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#6F675E">${esc(params.providerName)}</text>
  <text x="220" y="214" text-anchor="middle" font-family="ui-monospace, monospace" font-size="32" font-weight="700" fill="#1A1816">${esc(params.amountEtb)}</text>
  <line x1="48" y1="244" x2="392" y2="244" stroke="#EFEAE3" stroke-dasharray="6 6"/>
  <text x="52" y="280" font-family="system-ui, sans-serif" font-size="12" fill="#7D756C">Recipient</text>
  <text x="388" y="280" text-anchor="end" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#1A1816">${esc(params.cafeName)}</text>
  <text x="52" y="318" font-family="system-ui, sans-serif" font-size="12" fill="#7D756C">Account / Phone</text>
  <text x="388" y="318" text-anchor="end" font-family="ui-monospace, monospace" font-size="13" font-weight="600" fill="#1A1816">${esc(params.accountNumber)}</text>
  <text x="52" y="356" font-family="system-ui, sans-serif" font-size="12" fill="#7D756C">Transaction Ref</text>
  <text x="388" y="356" text-anchor="end" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="#D95D1E">${esc(params.reference)}</text>
  <text x="52" y="394" font-family="system-ui, sans-serif" font-size="12" fill="#7D756C">Status</text>
  <text x="388" y="394" text-anchor="end" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#1E9E5A">Completed</text>
  <rect x="48" y="432" width="344" height="68" rx="14" fill="#F8F6F2"/>
  <text x="220" y="462" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#6F675E">Verified electronic transfer receipt</text>
  <text x="220" y="482" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="#1A1816">ETB · Africa/Addis_Ababa</text>
</svg>`

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function randomCode(length: number, alphabet: string): string {
  let out = ""
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return out
}

export function createOrderFromTray(params: {
  cafeId: string
  entries: { item: FoodCardItem; quantity: number }[]
  pickupMode: PickupMode
  scheduledSlotIso?: string | null
  scheduledSlotLabel?: string | null
  customerName: string
  customerPhone: string
  customerNotes?: string
}): CustomerOrder {
  const cafe =
    SAMPLE_CAFES.find((c) => c.id === params.cafeId) ?? SAMPLE_CAFES[0]!

  const items: OrderLineItem[] = params.entries.map(({ item, quantity }) => ({
    menuItemId: item.id,
    title: item.title,
    imageUrl: item.imageUrl,
    categorySlug: item.categorySlug,
    unitPriceSantim: item.priceSantim,
    prepMinutes: item.prepMinutes,
    quantity,
    lineTotalSantim: item.priceSantim * quantity,
  }))

  const subtotalSantim = items.reduce(
    (sum, item) => sum + item.lineTotalSantim,
    0
  )
  const commission = calculateCommissionSplit(
    subtotalSantim,
    cafe.commissionMode
  )

  const now = new Date()
  const activeQueue = Array.from(
    { length: Math.min(cafe.activeOrders, 3) },
    (_, idx) => ({
      status: idx === 0 ? ("PREPARING" as const) : ("CONFIRMED" as const),
      pickupMode: "ASAP" as const,
      basePrepMinutes: 6 + idx * 2,
      estimatedReadyAt:
        idx === 0 ? new Date(now.getTime() + 4 * 60_000) : null,
      scheduledFor: null,
    })
  )

  const scheduledDate =
    params.pickupMode === "SCHEDULED" && params.scheduledSlotIso
      ? new Date(params.scheduledSlotIso)
      : null

  const eta = calculateOrderEta({
    items: items.map((item) => ({
      estimatedPrepMinutes: item.prepMinutes,
      quantity: item.quantity,
    })),
    activeQueue,
    concurrentCapacity: cafe.maxConcurrentOrders,
    now,
    scheduledFor: scheduledDate,
  })

  const digits = randomCode(4, "23456789")
  const suffix = randomCode(3, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789")
  const id = `ord-${digits.toLowerCase()}-${suffix.toLowerCase()}`
  const orderNumber = `ONT-${digits}`
  const pickupCode = `ONT-${suffix}`
  const qrToken = `ontime:pickup:${pickupCode}:${orderNumber}`
  const paymentExpiresAt = new Date(
    now.getTime() + PAYMENT_EXPIRY_MINUTES * 60_000
  ).toISOString()

  return {
    id,
    orderNumber,
    cafeId: cafe.id,
    cafeSlug: cafe.slug,
    cafeName: cafe.name,
    campusLocation: cafe.campusLocation,
    status: "AWAITING_PAYMENT",
    pickupMode: params.pickupMode,
    scheduledFor: scheduledDate?.toISOString(),
    scheduledTimeLabel: params.scheduledSlotLabel ?? undefined,
    customerName: params.customerName.trim(),
    customerPhone: params.customerPhone.trim(),
    customerNotes: params.customerNotes?.trim() || undefined,
    items,
    subtotalSantim,
    commissionModeSnapshot: cafe.commissionMode,
    customerFeeSantim: commission.customerFeeSantim,
    cafeFeeSantim: commission.cafeFeeSantim,
    platformCommissionSantim: commission.platformCommissionSantim,
    totalSantim: commission.totalSantim,
    isCommissionBillable: false,
    basePrepMinutes: eta.basePrepMinutes,
    queueDelayMinutes: eta.queueDelayMinutes,
    queuePosition: Math.max(1, cafe.activeOrders + 1),
    estimatedReadyAt: eta.estimatedReadyAt.toISOString(),
    pickupCode,
    qrToken,
    paymentExpiresAt,
    createdAt: now.toISOString(),
    reviews: [],
  }
}

export function buildSeededOrders(): CustomerOrder[] {
  const now = Date.now()
  const chechebsa = SAMPLE_FOODS[0]!
  const macchiato = SAMPLE_FOODS[3]!

  const activeOrder: CustomerOrder = {
    id: "ord-4821-7k2",
    orderNumber: "ONT-4821",
    cafeId: "cafe-lounge",
    cafeSlug: "student-lounge-cafe",
    cafeName: "Student Lounge Cafe",
    campusLocation: "Main Campus · Gate 2",
    status: "ALMOST_READY",
    pickupMode: "ASAP",
    customerName: "Abebe Kebede",
    customerPhone: "+251911000111",
    customerNotes: "Extra honey on the side",
    items: [
      {
        menuItemId: chechebsa.id,
        title: chechebsa.title,
        imageUrl: chechebsa.imageUrl,
        categorySlug: chechebsa.categorySlug,
        unitPriceSantim: chechebsa.priceSantim,
        prepMinutes: chechebsa.prepMinutes,
        quantity: 1,
        lineTotalSantim: chechebsa.priceSantim,
      },
    ],
    subtotalSantim: chechebsa.priceSantim,
    commissionModeSnapshot: "CUSTOMER_PAYS",
    customerFeeSantim: 500,
    cafeFeeSantim: 0,
    platformCommissionSantim: 500,
    totalSantim: chechebsa.priceSantim + 500,
    isCommissionBillable: true,
    basePrepMinutes: 8,
    queueDelayMinutes: 4,
    queuePosition: 1,
    estimatedReadyAt: new Date(now + 4 * 60_000).toISOString(),
    pickupCode: "ONT-7K2",
    qrToken: "ontime:pickup:ONT-7K2:ONT-4821",
    paymentExpiresAt: new Date(now - 2 * 60_000).toISOString(),
    createdAt: new Date(now - 10 * 60_000).toISOString(),
    confirmedAt: new Date(now - 8 * 60_000).toISOString(),
    preparingAt: new Date(now - 7 * 60_000).toISOString(),
    almostReadyAt: new Date(now - 60_000).toISOString(),
    paymentProof: {
      cafeBankAccountId: "bank-lounge-telebirr",
      providerName: "Telebirr Merchant",
      accountNumberOrPhone: "0911223344",
      transactionReference: "TXN-904182",
      screenshotDataUrl: generateSampleReceiptDataUrl({
        providerName: "Telebirr Merchant",
        accountNumber: "0911223344",
        amountEtb: "190.00 ETB",
        reference: "TXN-904182",
        cafeName: "Student Lounge Cafe",
      }),
      submittedAt: new Date(now - 9 * 60_000).toISOString(),
      verifiedAt: new Date(now - 8 * 60_000).toISOString(),
      verifiedByLabel: "Student Lounge Cashier",
    },
    reviews: [],
  }

  const completedOrder: CustomerOrder = {
    id: "ord-3715-9m4",
    orderNumber: "ONT-3715",
    cafeId: "cafe-library",
    cafeSlug: "central-library-bistro",
    cafeName: "Central Library Bistro",
    campusLocation: "Nelson Mandela Hall",
    status: "COMPLETED",
    pickupMode: "ASAP",
    customerName: "Abebe Kebede",
    customerPhone: "+251911000111",
    items: [
      {
        menuItemId: macchiato.id,
        title: macchiato.title,
        imageUrl: macchiato.imageUrl,
        categorySlug: macchiato.categorySlug,
        unitPriceSantim: macchiato.priceSantim,
        prepMinutes: macchiato.prepMinutes,
        quantity: 2,
        lineTotalSantim: macchiato.priceSantim * 2,
      },
    ],
    subtotalSantim: macchiato.priceSantim * 2,
    commissionModeSnapshot: "CAFE_ABSORBS",
    customerFeeSantim: 0,
    cafeFeeSantim: 500,
    platformCommissionSantim: 500,
    totalSantim: macchiato.priceSantim * 2,
    isCommissionBillable: true,
    basePrepMinutes: 3,
    queueDelayMinutes: 2,
    queuePosition: 1,
    estimatedReadyAt: new Date(now - 120 * 60_000).toISOString(),
    pickupCode: "ONT-9M4",
    qrToken: "ontime:pickup:ONT-9M4:ONT-3715",
    paymentExpiresAt: new Date(now - 135 * 60_000).toISOString(),
    createdAt: new Date(now - 140 * 60_000).toISOString(),
    confirmedAt: new Date(now - 138 * 60_000).toISOString(),
    preparingAt: new Date(now - 136 * 60_000).toISOString(),
    almostReadyAt: new Date(now - 128 * 60_000).toISOString(),
    readyAt: new Date(now - 124 * 60_000).toISOString(),
    completedAt: new Date(now - 120 * 60_000).toISOString(),
    paymentProof: {
      cafeBankAccountId: "bank-library-telebirr",
      providerName: "Telebirr",
      accountNumberOrPhone: "0933445566",
      transactionReference: "FT26341B8K10",
      screenshotDataUrl: generateSampleReceiptDataUrl({
        providerName: "Telebirr",
        accountNumber: "0933445566",
        amountEtb: "130.00 ETB",
        reference: "FT26341B8K10",
        cafeName: "Central Library Bistro",
      }),
      submittedAt: new Date(now - 139 * 60_000).toISOString(),
      verifiedAt: new Date(now - 138 * 60_000).toISOString(),
      verifiedByLabel: "Central Library Bistro Cashier",
    },
    reviews: [],
  }

  return [activeOrder, completedOrder]
}
