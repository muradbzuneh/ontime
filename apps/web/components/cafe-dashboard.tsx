"use client"

import * as React from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Coffee01Icon,
  Dish01Icon,
  FireIcon,
  Home01Icon,
  Notification01Icon,
  QrCodeIcon,
  Search01Icon,
  Settings01Icon,
  ShoppingBag01Icon,
  Store01Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import { CafeWorkspace } from "@/components/cafe-workspace"

type OrderStatus = "verify" | "preparing" | "almost-ready" | "ready" | "served"
type Order = {
  id: string
  customer: string
  initials: string
  items: string[]
  total: string
  placedAt: string
  pickupAt: string
  code: string
  status: OrderStatus
}

const INITIAL_ORDERS: Order[] = [
  {
    id: "ON-2481",
    customer: "Samrawit Bekele",
    initials: "SB",
    items: ["Special firfir", "Macchiato"],
    total: "ETB 185.00",
    placedAt: "2 min ago",
    pickupAt: "12:30 PM",
    code: "K7M2QX",
    status: "verify",
  },
  {
    id: "ON-2480",
    customer: "Nahom Tadesse",
    initials: "NT",
    items: ["Beyaynetu", "Water"],
    total: "ETB 240.00",
    placedAt: "5 min ago",
    pickupAt: "12:34 PM",
    code: "B3L8PF",
    status: "preparing",
  },
  {
    id: "ON-2478",
    customer: "Hana Alemu",
    initials: "HA",
    items: ["Shiro wot", "Sourdough injera"],
    total: "ETB 165.00",
    placedAt: "11 min ago",
    pickupAt: "12:25 PM",
    code: "R9N4WD",
    status: "almost-ready",
  },
  {
    id: "ON-2476",
    customer: "Dawit Girma",
    initials: "DG",
    items: ["Pasta be siga", "Mango juice"],
    total: "ETB 295.00",
    placedAt: "16 min ago",
    pickupAt: "12:20 PM",
    code: "F2C6AJ",
    status: "ready",
  },
]

const STATUS_LABELS: Record<OrderStatus, string> = {
  verify: "Payment check",
  preparing: "In the kitchen",
  "almost-ready": "Almost ready",
  ready: "Ready for pickup",
  served: "Served",
}

type OrderFilter = "all" | "attention" | "kitchen" | "pickup"

const FILTERS: { id: OrderFilter; label: string }[] = [
  { id: "all", label: "All orders" },
  { id: "attention", label: "Needs attention" },
  { id: "kitchen", label: "In kitchen" },
  { id: "pickup", label: "Pickup" },
]

const NAV_ITEMS = [
  { label: "Overview", icon: Home01Icon, active: true },
  { label: "Orders", icon: ShoppingBag01Icon, count: "4" },
  { label: "Menu", icon: Dish01Icon },
  { label: "Cafe profile", icon: Store01Icon },
]

function getAction(status: OrderStatus) {
  if (status === "verify")
    return { label: "Confirm payment", next: "preparing" as const }
  if (status === "preparing")
    return { label: "Mark almost ready", next: "almost-ready" as const }
  if (status === "almost-ready")
    return { label: "Mark ready", next: "ready" as const }
  if (status === "ready")
    return { label: "Mark served", next: "served" as const }
  return null
}

export function CafeDashboard() {
  const [orders, setOrders] = React.useState(INITIAL_ORDERS)
  const [filter, setFilter] = React.useState<OrderFilter>("all")
  const [search, setSearch] = React.useState("")
  const [isOpen, setIsOpen] = React.useState(true)

  const filteredOrders = orders.filter((order) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "attention" && order.status === "verify") ||
      (filter === "kitchen" &&
        ["preparing", "almost-ready"].includes(order.status)) ||
      (filter === "pickup" && order.status === "ready")
    const query = search.trim().toLowerCase()
    const matchesSearch =
      !query ||
      order.id.toLowerCase().includes(query) ||
      order.customer.toLowerCase().includes(query) ||
      order.items.join(" ").toLowerCase().includes(query)
    return matchesFilter && matchesSearch
  })

  function advanceOrder(orderId: string, next: OrderStatus) {
    setOrders((current) =>
      current.map((order) =>
        order.id === orderId ? { ...order, status: next } : order
      )
    )
  }

  const pendingPayments = orders.filter(
    (order) => order.status === "verify"
  ).length
  const activeOrders = orders.filter((order) =>
    ["preparing", "almost-ready"].includes(order.status)
  ).length
  const readyOrders = orders.filter((order) => order.status === "ready").length

  return (
    <CafeWorkspace
      active="overview"
      isOpen={isOpen}
      onToggleOpen={() => setIsOpen((value) => !value)}
    >
      <main
        id="overview"
        className="mx-auto max-w-[1500px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 xl:px-10"
      >
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary">
              <span className="size-1.5 rounded-full bg-primary" /> LUNCH
              SERVICE <span className="text-muted-foreground">·</span> TODAY
            </div>
            <h1 className="font-heading text-[34px] leading-[1.08] font-semibold tracking-[-0.045em] sm:text-[42px]">
              Good afternoon, Mekdes<span className="text-primary">.</span>
            </h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-[15px]">
              Here&apos;s what&apos;s happening at your cafe today.
            </p>
          </div>
          <Link href="/cafe/menu">
            <Button variant="ink" className="self-start sm:self-auto">
              <HugeiconsIcon icon={Dish01Icon} className="size-4" /> Add menu
              item
            </Button>
          </Link>
        </section>

        <section
          className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          aria-label="Today's cafe summary"
        >
          <MetricCard
            label="Orders today"
            value="38"
            detail="↑ 12% from yesterday"
            icon={ShoppingBag01Icon}
            tone="brand"
          />
          <MetricCard
            label="Needs payment check"
            value={String(pendingPayments).padStart(2, "0")}
            detail="Waiting for your review"
            icon={CheckmarkCircle02Icon}
            tone="warning"
          />
          <MetricCard
            label="In the kitchen"
            value={String(activeOrders).padStart(2, "0")}
            detail="Across 4 active orders"
            icon={FireIcon}
            tone="info"
          />
          <MetricCard
            label="Ready for pickup"
            value={String(readyOrders).padStart(2, "0")}
            detail="1 order waiting at counter"
            icon={QrCodeIcon}
            tone="success"
          />
        </section>

        <div className="mt-7 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_310px]">
          <section id="orders" className="min-w-0">
            <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="text-xs font-semibold tracking-[0.14em] text-muted-foreground">
                  LIVE OPERATIONS
                </div>
                <h2 className="mt-1 font-heading text-[25px] font-semibold tracking-[-0.035em]">
                  Order board{" "}
                  <span className="ml-1 align-middle font-sans text-xs font-medium text-muted-foreground">
                    {orders.filter((order) => order.status !== "served").length}{" "}
                    active
                  </span>
                </h2>
              </div>
              <div className="relative w-full sm:max-w-[220px]">
                <HugeiconsIcon
                  icon={Search01Icon}
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find an order…"
                  aria-label="Find an order"
                  className="h-10 w-full rounded-full bg-card pr-4 pl-10 text-sm shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.04] outline-none placeholder:text-muted-foreground focus:ring-4 focus:ring-primary/15"
                />
              </div>
            </div>

            <div
              className="mb-4 flex gap-1 overflow-x-auto rounded-full bg-wash p-1"
              role="tablist"
              aria-label="Filter orders"
            >
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.id}
                  onClick={() => setFilter(item.id)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition sm:px-4",
                    filter === item.id
                      ? "bg-card text-foreground shadow-[var(--shadow-pop)]"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredOrders.length ? (
                filteredOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onAdvance={advanceOrder}
                  />
                ))
              ) : (
                <Card className="rounded-[var(--radius-card)] border-0 p-10 text-center shadow-[var(--shadow-card)]">
                  <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-wash text-muted-foreground">
                    <HugeiconsIcon
                      icon={ShoppingBag01Icon}
                      className="size-5"
                    />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold">
                    No orders in this view
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try another filter or search for a different order.
                  </p>
                </Card>
              )}
            </div>
          </section>

          <aside className="space-y-4">
            <Card className="overflow-hidden rounded-[var(--radius-card)] border-0 p-0 shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between p-5 pb-4">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                    TODAY&apos;S PULSE
                  </div>
                  <div className="mt-1 font-heading text-xl font-semibold">
                    You&apos;re on a roll
                  </div>
                </div>
                <span className="rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success">
                  +12%
                </span>
              </div>
              <div className="mx-5 rounded-[var(--radius-inner)] bg-ink-surface p-4 text-ink-foreground">
                <div className="text-xs text-white/60">Sales so far</div>
                <div className="mt-1 font-mono text-[28px] font-medium tracking-[-0.05em]">
                  ETB 8,450
                  <span className="text-base text-white/50">.00</span>
                </div>
                <div
                  className="mt-4 flex h-[70px] items-end gap-1.5"
                  aria-label="Sales trend chart"
                >
                  {[
                    30, 45, 34, 60, 44, 73, 50, 66, 48, 86, 62, 100, 72, 91, 66,
                    81, 54, 75, 93, 62, 82, 56, 70, 92,
                  ].map((height, index) => (
                    <span
                      key={index}
                      className={cn(
                        "flex-1 rounded-t-sm",
                        index === 11 ? "bg-brand-bright" : "bg-white/20"
                      )}
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-white/50">
                  <span>9 AM</span>
                  <span>11 AM</span>
                  <span>1 PM</span>
                  <span>3 PM</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 p-5">
                <div>
                  <div className="text-xs text-muted-foreground">
                    Avg. order value
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold">
                    ETB 222.37
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">
                    Orders fulfilled
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold">
                    34{" "}
                    <span className="font-sans text-xs font-normal text-muted-foreground">
                      of 38
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            <Card
              id="pickup"
              className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                    UP NEXT
                  </div>
                  <h3 className="mt-1 font-heading text-lg font-semibold">
                    Scheduled pickups
                  </h3>
                </div>
                <span className="grid size-9 place-items-center rounded-full bg-info-soft text-info">
                  <HugeiconsIcon icon={QrCodeIcon} className="size-[17px]" />
                </span>
              </div>
              <div className="mt-4 space-y-3">
                <PickupRow
                  time="12:25"
                  customer="Hana Alemu"
                  order="ON-2478"
                  status="Start cooking by 12:17"
                />
                <PickupRow
                  time="12:30"
                  customer="Samrawit Bekele"
                  order="ON-2481"
                  status="Payment needs review"
                  urgent
                />
                <PickupRow
                  time="12:34"
                  customer="Nahom Tadesse"
                  order="ON-2480"
                  status="In the kitchen"
                />
              </div>
              <a
                href="#orders"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary"
              >
                View order board{" "}
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
              </a>
            </Card>

            <Card
              id="cafe-tools"
              className="rounded-[var(--radius-card)] border-0 bg-gradient-to-br from-brand-soft to-card p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-2xl bg-card text-primary shadow-[var(--shadow-pop)]">
                  <HugeiconsIcon icon={Dish01Icon} className="size-[18px]" />
                </div>
                <div>
                  <div className="font-heading text-base font-semibold">
                    Your menu is looking good
                  </div>
                  <div className="text-xs text-muted-foreground">
                    12 items · 10 available
                  </div>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-primary/10">
                <div className="h-full w-[83%] rounded-full bg-primary" />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Keep your availability up to date so customers know what&apos;s
                fresh.
              </p>
              <Link href="/cafe/menu" className="block">
                <Button variant="white" size="sm" className="mt-3 w-full">
                  Manage menu{" "}
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
                </Button>
              </Link>
            </Card>
          </aside>
        </div>

        <footer className="mt-10 flex flex-col gap-2 border-t border-border/70 pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© 2025 ontime.et · Made for the campus rush.</span>
          <span>
            Last updated just now{" "}
            <span className="ml-1 inline-block size-1.5 animate-pulse rounded-full bg-success align-middle" />
          </span>
        </footer>
      </main>
    </CafeWorkspace>
  )
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  tone,
}: {
  label: string
  value: string
  detail: string
  icon: typeof Dish01Icon
  tone: "brand" | "warning" | "info" | "success"
}) {
  const tones = {
    brand: "bg-brand-soft text-brand-soft-foreground",
    warning: "bg-warning-soft text-warning",
    info: "bg-info-soft text-info",
    success: "bg-success-soft text-success",
  }
  return (
    <Card className="rounded-[var(--radius-card)] border-0 p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-muted-foreground">
            {label}
          </div>
          <div className="mt-2 font-heading text-[30px] leading-none font-semibold tracking-[-0.05em] tabular-nums">
            {value}
          </div>
        </div>
        <span
          className={cn(
            "grid size-10 place-items-center rounded-2xl",
            tones[tone]
          )}
        >
          <HugeiconsIcon
            icon={icon}
            className="size-[18px]"
            strokeWidth={1.9}
          />
        </span>
      </div>
      <div className="mt-3 text-[11px] text-muted-foreground">{detail}</div>
    </Card>
  )
}

function OrderCard({
  order,
  onAdvance,
}: {
  order: Order
  onAdvance: (orderId: string, next: OrderStatus) => void
}) {
  const action = getAction(order.status)
  const isAttention = order.status === "verify"
  return (
    <Card
      className={cn(
        "rounded-[var(--radius-card)] border-0 p-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-lift)] sm:p-5",
        isAttention && "ring-1 ring-warning/30"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold",
              isAttention
                ? "bg-warning-soft text-warning"
                : "bg-wash text-foreground"
            )}
          >
            {order.initials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="truncate text-sm font-semibold">
                {order.customer}
              </h3>
              <span className="font-mono text-[11px] text-muted-foreground">
                {order.id}
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {order.items.join(" · ")}
            </p>
          </div>
        </div>
        <div className="ml-auto text-right">
          <div className="font-mono text-sm font-semibold">{order.total}</div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            {order.placedAt}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
              isAttention
                ? "bg-warning-soft text-warning"
                : order.status === "ready"
                  ? "bg-success-soft text-success"
                  : "bg-wash text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                isAttention
                  ? "bg-warning"
                  : order.status === "ready"
                    ? "bg-success"
                    : "bg-primary"
              )}
            />
            {STATUS_LABELS[order.status]}
          </span>
          <span className="text-xs text-muted-foreground">
            Pickup{" "}
            <span className="font-mono font-medium text-foreground">
              {order.pickupAt}
            </span>
          </span>
          <span className="text-xs text-muted-foreground">
            Code{" "}
            <span className="font-mono font-semibold tracking-[0.08em] text-foreground">
              {order.code}
            </span>
          </span>
        </div>
        {action ? (
          <Button
            variant={
              isAttention
                ? "brand"
                : order.status === "ready"
                  ? "ink"
                  : "secondary"
            }
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => onAdvance(order.id, action.next)}
          >
            {action.label}
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
          </Button>
        ) : (
          <span className="text-xs font-semibold text-success">Completed</span>
        )}
      </div>
    </Card>
  )
}

function PickupRow({
  time,
  customer,
  order,
  status,
  urgent = false,
}: {
  time: string
  customer: string
  order: string
  status: string
  urgent?: boolean
}) {
  return (
    <div className="flex gap-3">
      <div className="w-11 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums">
        {time}
      </div>
      <div
        className={cn(
          "relative min-w-0 flex-1 border-l pb-3 pl-3",
          urgent ? "border-warning/60" : "border-border"
        )}
      >
        <span
          className={cn(
            "absolute top-1 -left-[4px] size-[7px] rounded-full ring-2 ring-card",
            urgent ? "bg-warning" : "bg-primary/50"
          )}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold">{customer}</span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {order}
          </span>
        </div>
        <div
          className={cn(
            "mt-1 text-[11px]",
            urgent ? "font-medium text-warning" : "text-muted-foreground"
          )}
        >
          {status}
        </div>
      </div>
    </div>
  )
}
