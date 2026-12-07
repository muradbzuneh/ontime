"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  calculateCommissionSplit,
  computeBasePrepMinutes,
  createCustomerOrderSchema,
} from "@workspace/shared"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Delete02Icon,
  Location01Icon,
  MinusSignIcon,
  Shield01Icon,
  ShoppingBag01Icon,
  Store01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@workspace/ui/components/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { FoodImage } from "@workspace/ui/components/food-artwork"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { PriceTag, formatEtbAmount } from "@workspace/ui/components/price-tag"
import { Separator } from "@workspace/ui/components/separator"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import { RequireCustomerAuth } from "@/components/require-customer-auth"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useStorefront } from "@/components/storefront-provider"
import { authClient } from "@/lib/auth-client"
import { buildScheduledPickupSlots, formatEatTime } from "@/lib/orders"

export function CheckoutView() {
  const router = useRouter()
  const { data: session } = authClient.useSession()
  const {
    cartEntries,
    activeCafe,
    pickupMode,
    setPickupMode,
    updateQty,
    removeFromCart,
    placeOrder,
  } = useStorefront()

  const basePrepMinutes = React.useMemo(
    () =>
      computeBasePrepMinutes(
        cartEntries.map((entry) => ({
          estimatedPrepMinutes: entry.item.prepMinutes,
          quantity: entry.quantity,
        }))
      ),
    [cartEntries]
  )

  const scheduledSlots = React.useMemo(
    () => buildScheduledPickupSlots(basePrepMinutes),
    [basePrepMinutes]
  )

  const [selectedSlotValue, setSelectedSlotValue] = React.useState<string>("")
  const [customerName, setCustomerName] = React.useState("")
  const [customerPhone, setCustomerPhone] = React.useState("0911223344")
  const [customerNotes, setCustomerNotes] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  )
  const [formError, setFormError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (session?.user?.name && !customerName) {
      setCustomerName(session.user.name)
    }
  }, [session?.user, customerName])

  React.useEffect(() => {
    if (
      pickupMode === "SCHEDULED" &&
      scheduledSlots.length > 0 &&
      !scheduledSlots.some((slot) => slot.value === selectedSlotValue)
    ) {
      setSelectedSlotValue(scheduledSlots[0]!.value)
    }
  }, [pickupMode, scheduledSlots, selectedSlotValue])

  const commissionMode = activeCafe?.commissionMode ?? "CUSTOMER_PAYS"
  const subtotalSantim = cartEntries.reduce(
    (sum, entry) => sum + entry.item.priceSantim * entry.quantity,
    0
  )
  const split = calculateCommissionSplit(subtotalSantim, commissionMode)
  const queueWaitMinutes = activeCafe?.queueWaitMinutes ?? 4
  const totalAsapMinutes = basePrepMinutes + queueWaitMinutes
  const estimatedAsapReady = React.useMemo(
    () => new Date(Date.now() + totalAsapMinutes * 60_000),
    [totalAsapMinutes]
  )
  const selectedSlot = scheduledSlots.find(
    (slot) => slot.value === selectedSlotValue
  )

  function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault()
    if (!activeCafe || cartEntries.length === 0) return

    setFieldErrors({})
    setFormError(null)

    const parsed = createCustomerOrderSchema.safeParse({
      cafeId: activeCafe.id,
      pickupMode,
      scheduledTimeSlot:
        pickupMode === "SCHEDULED" ? selectedSlotValue || null : null,
      customerName,
      customerPhone,
      customerNotes: customerNotes.trim() || null,
      items: cartEntries.map((entry) => ({
        menuItemId: entry.item.id,
        quantity: entry.quantity,
      })),
    })

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form")
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setFieldErrors(nextErrors)
      setFormError(
        parsed.error.issues[0]?.message ??
          "Please review your checkout details."
      )
      return
    }

    setSubmitting(true)
    try {
      const order = placeOrder({
        pickupMode: parsed.data.pickupMode,
        scheduledSlotIso:
          parsed.data.pickupMode === "SCHEDULED" ? selectedSlot?.iso : null,
        scheduledSlotLabel:
          parsed.data.pickupMode === "SCHEDULED" ? selectedSlot?.label : null,
        customerName: parsed.data.customerName,
        customerPhone: parsed.data.customerPhone,
        customerNotes: parsed.data.customerNotes ?? undefined,
      })
      router.push(`/orders/${order.id}/pay`)
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not place your order."
      )
      setSubmitting(false)
    }
  }

  return (
    <RequireCustomerAuth activeNav="orders">
      <div className="flex min-h-dvh flex-col">
      <SiteHeader activeNav="orders" />

      <main className="container-page flex-1 pt-6 pb-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/foods" />}>
                  Foods
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Checkout</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <Link
            href="/foods"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            Add more dishes
          </Link>
        </div>

        {/* Step Indicator */}
        <div className="mb-8 flex flex-wrap items-center gap-2 sm:gap-3">
          {[
            { num: "01", label: "Review & Pickup", active: true },
            { num: "02", label: "Direct Payment", active: false },
            { num: "03", label: "Live Verification & QR", active: false },
          ].map((step, index) => (
            <React.Fragment key={step.num}>
              <div
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold",
                  step.active
                    ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                    : "bg-card text-muted-foreground ring-1 ring-border"
                )}
              >
                <span className="font-mono text-[11px] opacity-75">
                  {step.num}
                </span>
                <span>{step.label}</span>
              </div>
              {index < 2 && (
                <span className="hidden h-px w-6 bg-border sm:inline-block" />
              )}
            </React.Fragment>
          ))}
        </div>

        {cartEntries.length === 0 || !activeCafe ? (
          <Card className="mx-auto max-w-xl p-8">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HugeiconsIcon icon={ShoppingBag01Icon} />
                </EmptyMedia>
                <EmptyTitle>Your checkout tray is empty</EmptyTitle>
                <EmptyDescription>
                  Add dishes from a single campus cafe to calculate live prep
                  time and proceed to direct bank payment.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="brand" onClick={() => router.push("/foods")}>
                    Browse campus menu
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/orders")}
                  >
                    View my orders
                  </Button>
                </div>
              </EmptyContent>
            </Empty>
          </Card>
        ) : (
          <form
            onSubmit={handlePlaceOrder}
            className="grid items-start gap-7 lg:grid-cols-12"
          >
            {/* Left Column: Cafe, Items, Pickup Timing, Contact */}
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="eyebrow">Single-cafe pre-order</p>
                <h1 className="mt-1 text-3xl sm:text-4xl">
                  Review your tray &amp; pickup time
                </h1>
              </div>

              {/* Active Cafe Header */}
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground">
                      <HugeiconsIcon icon={Store01Icon} className="size-6" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold">
                          {activeCafe.name}
                        </h2>
                        <Badge variant="success" size="sm">
                          Accepting orders
                        </Badge>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <HugeiconsIcon
                          icon={Location01Icon}
                          className="size-3.5"
                        />
                        {activeCafe.campusLocation} ·{" "}
                        {activeCafe.activeOrders} active orders in kitchen
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" size="sm">
                    <HugeiconsIcon icon={Clock01Icon} className="size-3.5" />~
                    {activeCafe.queueWaitMinutes} min queue
                  </Badge>
                </div>

                <Separator className="my-4" />

                <ul className="space-y-3">
                  {cartEntries.map(({ item, quantity }) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-3.5 rounded-[var(--radius-inner)] bg-wash p-3.5"
                    >
                      <FoodImage
                        src={item.imageUrl}
                        alt={item.title}
                        seed={item.id}
                        categorySlug={item.categorySlug}
                        showIcon={false}
                        className="size-16 shrink-0 rounded-2xl"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/items/${item.id}`}
                          className="line-clamp-1 font-heading text-sm font-semibold hover:text-primary"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatEtbAmount(item.priceSantim)} each · ~
                          {item.prepMinutes} min prep
                        </p>
                        <PriceTag
                          santim={item.priceSantim * quantity}
                          size="sm"
                          className="mt-1"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 rounded-full bg-card p-1 shadow-[var(--shadow-pop)]">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            aria-label={`Decrease ${item.title}`}
                            className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-wash hover:text-foreground"
                          >
                            <HugeiconsIcon
                              icon={MinusSignIcon}
                              className="size-3.5"
                            />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            aria-label={`Increase ${item.title}`}
                            className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-wash hover:text-foreground"
                          >
                            <HugeiconsIcon
                              icon={Add01Icon}
                              className="size-3.5"
                            />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.title}`}
                          className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive-soft hover:text-destructive"
                        >
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            className="size-4"
                          />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Want to add a drink or side from {activeCafe.name}?
                  </span>
                  <Link
                    href={`/foods?cafe=${encodeURIComponent(activeCafe.slug)}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    + Add items
                  </Link>
                </div>
              </Card>

              {/* Pickup Timing Card */}
              <Card className="space-y-5 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">Pickup timing</h2>
                    <p className="text-xs text-muted-foreground">
                      Choose immediate queue entry or reserve a later campus
                      break slot.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    Africa/Addis_Ababa (EAT)
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPickupMode("ASAP")}
                    className={cn(
                      "rounded-[var(--radius-inner)] p-4 text-left transition",
                      pickupMode === "ASAP"
                        ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                        : "bg-wash text-foreground hover:bg-muted"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-heading text-sm font-semibold">
                        <HugeiconsIcon
                          icon={Clock01Icon}
                          className={cn(
                            "size-4",
                            pickupMode === "ASAP"
                              ? "text-brand-bright"
                              : "text-primary"
                          )}
                        />
                        ASAP Pickup
                      </span>
                      {pickupMode === "ASAP" && (
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          className="size-4 text-brand-bright"
                        />
                      )}
                    </div>
                    <p
                      className={cn(
                        "mt-2 text-xs",
                        pickupMode === "ASAP"
                          ? "text-white/75"
                          : "text-muted-foreground"
                      )}
                    >
                      Enters kitchen immediately after verification · Ready ~
                      {totalAsapMinutes} min ({formatEatTime(estimatedAsapReady)})
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickupMode("SCHEDULED")}
                    className={cn(
                      "rounded-[var(--radius-inner)] p-4 text-left transition",
                      pickupMode === "SCHEDULED"
                        ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                        : "bg-wash text-foreground hover:bg-muted"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-heading text-sm font-semibold">
                        <HugeiconsIcon
                          icon={Calendar03Icon}
                          className={cn(
                            "size-4",
                            pickupMode === "SCHEDULED"
                              ? "text-brand-bright"
                              : "text-primary"
                          )}
                        />
                        Schedule for Later
                      </span>
                      {pickupMode === "SCHEDULED" && (
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          className="size-4 text-brand-bright"
                        />
                      )}
                    </div>
                    <p
                      className={cn(
                        "mt-2 text-xs",
                        pickupMode === "SCHEDULED"
                          ? "text-white/75"
                          : "text-muted-foreground"
                      )}
                    >
                      Kitchen times cooking so your meal is hot at your break.
                    </p>
                  </button>
                </div>

                {pickupMode === "SCHEDULED" && (
                  <div className="space-y-2.5 rounded-[var(--radius-inner)] bg-wash p-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        Available pickup slots today (EAT)
                      </Label>
                      <span className="text-xs text-muted-foreground">
                        Min {basePrepMinutes + 10} min ahead
                      </span>
                    </div>
                    {scheduledSlots.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No remaining scheduled slots today before closing.
                        Please select ASAP pickup.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {scheduledSlots.map((slot) => {
                          const active = selectedSlotValue === slot.value
                          return (
                            <button
                              key={slot.value}
                              type="button"
                              onClick={() => setSelectedSlotValue(slot.value)}
                              className={cn(
                                "rounded-full px-3.5 py-2 font-mono text-xs font-semibold transition",
                                active
                                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-glow)]"
                                  : "bg-card text-foreground ring-1 ring-border hover:border-primary/40"
                              )}
                            >
                              {slot.label}
                            </button>
                          )
                        })}
                      </div>
                    )}
                    {fieldErrors.scheduledTimeSlot && (
                      <p className="text-xs text-destructive">
                        {fieldErrors.scheduledTimeSlot}
                      </p>
                    )}
                  </div>
                )}
              </Card>

              {/* Pickup Contact & Kitchen Notes */}
              <Card className="space-y-4 p-5 sm:p-6">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-full bg-wash text-foreground">
                    <HugeiconsIcon icon={UserIcon} className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold">
                      Pickup details &amp; kitchen notes
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Shown to the cafe cashier when verifying your transfer and
                      calling your name.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="checkout-name">Full name</Label>
                    <Input
                      id="checkout-name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Abebe Kebede"
                      aria-invalid={Boolean(fieldErrors.customerName)}
                    />
                    {fieldErrors.customerName && (
                      <p className="text-xs text-destructive">
                        {fieldErrors.customerName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="checkout-phone">Phone number</Label>
                    <Input
                      id="checkout-phone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+251911223344"
                      className="font-mono"
                      aria-invalid={Boolean(fieldErrors.customerPhone)}
                    />
                    {fieldErrors.customerPhone && (
                      <p className="text-xs text-destructive">
                        {fieldErrors.customerPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="checkout-notes">
                    Order instructions{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Textarea
                    id="checkout-notes"
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="e.g., No chili, less sugar in macchiato, pack separately..."
                    maxLength={300}
                  />
                  {fieldErrors.customerNotes && (
                    <p className="text-xs text-destructive">
                      {fieldErrors.customerNotes}
                    </p>
                  )}
                </div>
              </Card>
            </div>

            {/* Right Column: Fee Transparency & Place Order */}
            <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
              <div className="surface-dark relative overflow-hidden p-6 sm:p-7">
                <div
                  className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full opacity-25 blur-3xl"
                  style={{ background: "var(--gradient-brand)" }}
                />

                <div className="relative space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-xl font-semibold text-white">
                      Payment summary
                    </h2>
                    <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] text-white/80">
                      ETB · Direct
                    </span>
                  </div>

                  <dl className="space-y-3 text-sm">
                    <div className="flex items-center justify-between text-white/75">
                      <dt>
                        Food subtotal ({cartEntries.reduce((s, e) => s + e.quantity, 0)}{" "}
                        items)
                      </dt>
                      <dd className="font-mono tabular-nums text-white">
                        {formatEtbAmount(subtotalSantim, true)}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between text-white/75">
                      <dt className="flex flex-wrap items-center gap-2">
                        <span>ontime.et service fee</span>
                        {commissionMode === "CAFE_ABSORBS" && (
                          <Badge variant="success" size="sm">
                            Covered by cafe
                          </Badge>
                        )}
                        {commissionMode === "SPLIT" && (
                          <Badge variant="info" size="sm">
                            50/50 split
                          </Badge>
                        )}
                      </dt>
                      <dd className="font-mono tabular-nums text-white">
                        {formatEtbAmount(split.customerFeeSantim, true)}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between text-white/75">
                      <dt>Estimated ready</dt>
                      <dd className="font-mono text-xs text-white">
                        {pickupMode === "SCHEDULED" && selectedSlot
                          ? selectedSlot.label
                          : `~${totalAsapMinutes} min (${formatEatTime(estimatedAsapReady)})`}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex items-end justify-between border-t border-white/10 pt-4">
                    <div>
                      <p className="text-xs text-white/60">Total to transfer</p>
                      <p className="mt-0.5 text-[11px] text-white/45">
                        100% paid directly to {activeCafe.name}
                      </p>
                    </div>
                    <PriceTag
                      santim={split.totalSantim}
                      size="lg"
                      tone="light"
                      showDecimals
                      className="[&>span]:text-3xl"
                    />
                  </div>

                  {formError && (
                    <div className="rounded-2xl bg-destructive/20 px-4 py-3 text-xs text-white ring-1 ring-destructive/40">
                      {formError}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="brand"
                    size="lg"
                    disabled={submitting}
                    className="w-full"
                  >
                    {submitting
                      ? "Creating order…"
                      : "Place Order & View Bank Details"}
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      className="size-4"
                    />
                  </Button>

                  <div className="flex items-start gap-2.5 rounded-2xl bg-white/[0.06] p-3.5 text-xs leading-relaxed text-white/70">
                    <HugeiconsIcon
                      icon={Shield01Icon}
                      className="mt-0.5 size-4 shrink-0 text-brand-bright"
                    />
                    <p>
                      Next step: transfer the exact ETB total via Telebirr or
                      CBE and upload your confirmation screenshot within 15
                      minutes.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </form>
        )}
      </main>

      <SiteFooter />
    </div>
    </RequireCustomerAuth>
  )
}
