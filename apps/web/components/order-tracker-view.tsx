"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { submitOrderReviewSchema, type OrderStatus } from "@workspace/shared"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Copy01Icon,
  FireIcon,
  Location01Icon,
  Notification01Icon,
  QrCodeIcon,
  ReceiptDollarIcon,
  Shield01Icon,
  SparklesIcon,
  StarIcon,
  Store01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { FoodImage } from "@workspace/ui/components/food-artwork"
import { PriceTag, formatEtbAmount } from "@workspace/ui/components/price-tag"
import { Progress } from "@workspace/ui/components/progress"
import { Separator } from "@workspace/ui/components/separator"
import { OrderStatusBadge } from "@workspace/ui/components/status-badge"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import { PickupQrCode } from "@/components/pickup-qr-code"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useStorefront } from "@/components/storefront-provider"
import { formatEatDateTime, formatEatTime } from "@/lib/orders"

const TRACKER_STEPS: {
  status: OrderStatus
  label: string
  hint: string
}[] = [
  {
    status: "PAYMENT_SUBMITTED",
    label: "Payment Submitted",
    hint: "Receipt uploaded",
  },
  {
    status: "CONFIRMED",
    label: "Confirmed",
    hint: "Payment verified",
  },
  {
    status: "PREPARING",
    label: "Preparing",
    hint: "Cooking in kitchen",
  },
  {
    status: "ALMOST_READY",
    label: "Almost Ready",
    hint: "~5 min alert sent",
  },
  {
    status: "READY",
    label: "Ready",
    hint: "At pickup counter",
  },
  {
    status: "COMPLETED",
    label: "Picked Up",
    hint: "QR verified",
  },
]

function getStepIndex(status: OrderStatus): number {
  const idx = TRACKER_STEPS.findIndex((s) => s.status === status)
  return idx
}

function formatEtaCountdown(targetIso: string, nowMs: number): string {
  const diffMs = Math.max(0, new Date(targetIso).getTime() - nowMs)
  const totalSecs = Math.floor(diffMs / 1000)
  const mins = Math.floor(totalSecs / 60)
  const secs = totalSecs % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function OrderTrackerView({ orderId }: { orderId: string }) {
  const router = useRouter()
  const {
    ordersHydrated,
    getOrderById,
    verifyOrderPayment,
    rejectOrderPayment,
    advanceOrderStatus,
    cancelOrder,
    submitOrderReview,
    reorderToTray,
    setCartOpen,
  } = useStorefront()

  const order = getOrderById(orderId)
  const [nowMs, setNowMs] = React.useState(() => Date.now())
  const [copiedCode, setCopiedCode] = React.useState(false)
  const [receiptModalOpen, setReceiptModalOpen] = React.useState(false)
  const [pushStatus, setPushStatus] = React.useState<
    "idle" | "enabled" | "denied"
  >("idle")
  const [autoProgress, setAutoProgress] = React.useState(false)
  const [verificationStage, setVerificationStage] = React.useState<0 | 1 | 2>(0)

  // Per-item review draft state when order is COMPLETED
  const [draftRatings, setDraftRatings] = React.useState<Record<string, number>>(
    {}
  )
  const [draftComments, setDraftComments] = React.useState<
    Record<string, string>
  >({})
  const [reviewError, setReviewError] = React.useState<string | null>(null)
  const [reviewSavedItemId, setReviewSavedItemId] = React.useState<
    string | null
  >(null)

  React.useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  // Realistic payment verification sequence when landing in PAYMENT_SUBMITTED
  React.useEffect(() => {
    if (!order || order.status !== "PAYMENT_SUBMITTED") return

    setVerificationStage(0)
    const t1 = window.setTimeout(() => setVerificationStage(1), 1100)
    const t2 = window.setTimeout(() => setVerificationStage(2), 2300)
    const t3 = window.setTimeout(() => {
      verifyOrderPayment(order.id)
    }, 3600)

    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
  }, [order, verifyOrderPayment])

  // Optional auto-simulation for kitchen progression after payment is verified
  React.useEffect(() => {
    if (!autoProgress || !order) return

    const nextMap: Partial<Record<OrderStatus, OrderStatus>> = {
      CONFIRMED: "PREPARING",
      PREPARING: "ALMOST_READY",
      ALMOST_READY: "READY",
    }
    const next = nextMap[order.status]
    if (!next) return

    const timer = window.setTimeout(() => {
      advanceOrderStatus(order.id, next)
    }, 4500)

    return () => window.clearTimeout(timer)
  }, [autoProgress, order, advanceOrderStatus])

  async function handleEnableAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPushStatus("enabled")
      return
    }
    if (Notification.permission === "granted") {
      setPushStatus("enabled")
      return
    }
    try {
      const result = await Notification.requestPermission()
      setPushStatus(result === "denied" ? "denied" : "enabled")
    } catch {
      setPushStatus("enabled")
    }
  }

  function handleCopyPickupCode(code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code)
    }
    setCopiedCode(true)
    window.setTimeout(() => setCopiedCode(false), 1800)
  }

  function handleSaveReview(menuItemId: string) {
    if (!order) return
    setReviewError(null)
    const rating = draftRatings[menuItemId] ?? 5
    const comment = draftComments[menuItemId] ?? ""
    const parsed = submitOrderReviewSchema.safeParse({
      menuItemId,
      rating,
      comment,
    })
    if (!parsed.success) {
      setReviewError(
        parsed.error.issues[0]?.message ?? "Please select a valid rating."
      )
      return
    }
    submitOrderReview({
      orderId: order.id,
      menuItemId: parsed.data.menuItemId,
      rating: parsed.data.rating,
      comment: parsed.data.comment ?? "",
    })
    setReviewSavedItemId(menuItemId)
    window.setTimeout(() => {
      setReviewSavedItemId((prev) => (prev === menuItemId ? null : prev))
    }, 2500)
  }

  if (!ordersHydrated) {
    return (
      <div className="flex min-h-dvh flex-col">
        <SiteHeader activeNav="orders" />
        <main className="container-page flex flex-1 items-center justify-center py-20">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="size-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
            Loading live order tracker…
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex min-h-dvh flex-col">
        <SiteHeader activeNav="orders" />
        <main className="container-page flex-1 py-16">
          <Card className="mx-auto max-w-xl p-8">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HugeiconsIcon icon={Alert02Icon} />
                </EmptyMedia>
                <EmptyTitle>Order not found</EmptyTitle>
                <EmptyDescription>
                  We couldn&apos;t locate this order in your session. Check your
                  orders list or start a fresh order.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="brand" onClick={() => router.push("/orders")}>
                    View my orders
                  </Button>
                  <Button variant="outline" onClick={() => router.push("/foods")}>
                    Browse foods
                  </Button>
                </div>
              </EmptyContent>
            </Empty>
          </Card>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const currentStepIdx = getStepIndex(order.status)
  const progressValue =
    currentStepIdx >= 0
      ? Math.round(((currentStepIdx + 1) / TRACKER_STEPS.length) * 100)
      : 0

  const isPaymentVerified = Boolean(order.paymentProof?.verifiedAt)
  const isQrUnlocked =
    order.status === "CONFIRMED" ||
    order.status === "PREPARING" ||
    order.status === "ALMOST_READY" ||
    order.status === "READY" ||
    order.status === "COMPLETED"
  const isTerminalIssue =
    order.status === "REJECTED" || order.status === "CANCELLED"
  const canCancel =
    order.status === "AWAITING_PAYMENT" || order.status === "PAYMENT_SUBMITTED"

  return (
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
                <BreadcrumbLink render={<Link href="/orders" />}>
                  Orders
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{order.orderNumber}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            All orders
          </Link>
        </div>

        {/* Order Hero Header */}
        <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-muted-foreground">
                TICKET #{order.orderNumber}
              </span>
              <OrderStatusBadge status={order.status} />
              <Badge variant="secondary" size="sm">
                <HugeiconsIcon icon={Clock01Icon} className="size-3" />
                {order.pickupMode === "SCHEDULED" && order.scheduledTimeLabel
                  ? `Scheduled · ${order.scheduledTimeLabel}`
                  : "ASAP Pickup"}
              </Badge>
              {isPaymentVerified && (
                <Badge variant="success" size="sm">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-3"
                  />
                  Payment verified
                </Badge>
              )}
            </div>

            <h1 className="mt-2.5 text-3xl sm:text-4xl">{order.cafeName}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <HugeiconsIcon icon={Location01Icon} className="size-4" />
                {order.campusLocation}
              </span>
              <span>·</span>
              <span>Placed {formatEatDateTime(order.createdAt)} EAT</span>
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-xs font-medium text-foreground shadow-[var(--shadow-pop)] ring-1 ring-border">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            Live queue sync
          </div>
        </div>

        {/* Contextual Alert Banners */}
        {order.status === "AWAITING_PAYMENT" && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-warning-soft p-5 text-foreground ring-1 ring-warning/30">
            <div className="flex items-start gap-3">
              <HugeiconsIcon
                icon={Clock01Icon}
                className="mt-0.5 size-5 shrink-0 text-warning"
              />
              <div>
                <p className="font-heading text-base font-semibold">
                  Waiting for your transfer screenshot
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Transfer {formatEtbAmount(order.totalSantim, true)} to{" "}
                  {order.cafeName} before{" "}
                  {formatEatTime(order.paymentExpiresAt)} EAT so the kitchen can
                  verify and start cooking.
                </p>
              </div>
            </div>
            <Button
              variant="brand"
              onClick={() => router.push(`/orders/${order.id}/pay`)}
            >
              Pay &amp; Upload Proof
              <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
            </Button>
          </div>
        )}

        {order.status === "PAYMENT_SUBMITTED" && (
          <Card className="mb-6 border-0 bg-ink-surface p-6 text-white shadow-[var(--shadow-lift)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-bright">
                  <span className="size-2 animate-ping rounded-full bg-brand-bright" />
                  Cashier Verification in Progress
                </div>
                <h2 className="font-heading text-2xl text-white">
                  Checking your {order.paymentProof?.providerName ?? "payment"}{" "}
                  receipt…
                </h2>
                <p className="max-w-xl text-sm text-white/70">
                  Reference{" "}
                  <span className="font-mono font-semibold text-white">
                    {order.paymentProof?.transactionReference}
                  </span>{" "}
                  for{" "}
                  <span className="font-mono font-semibold text-white">
                    {formatEtbAmount(order.totalSantim, true)}
                  </span>{" "}
                  has been sent to {order.cafeName}. Your kitchen queue slot and
                  QR code unlock as soon as it confirms.
                </p>
              </div>

              <Button
                variant="brand"
                size="sm"
                onClick={() => verifyOrderPayment(order.id)}
              >
                <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4" />
                Complete verification now
              </Button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                {
                  idx: 0,
                  title: "Receipt uploaded",
                  sub: "Encrypted & attached to ticket",
                },
                {
                  idx: 1,
                  title: "Matching SMS & FT ref",
                  sub: `${order.paymentProof?.transactionReference ?? "Ref"} · ${formatEtbAmount(order.totalSantim, true)}`,
                },
                {
                  idx: 2,
                  title: "Confirming queue slot",
                  sub: `Assigning #${order.queuePosition} at ${order.cafeName}`,
                },
              ].map((step) => {
                const done = verificationStage > step.idx
                const active = verificationStage === step.idx
                return (
                  <div
                    key={step.idx}
                    className="flex items-start gap-2.5 rounded-2xl bg-white/[0.07] p-3.5"
                  >
                    {done ? (
                      <HugeiconsIcon
                        icon={CheckmarkCircle02Icon}
                        className="mt-0.5 size-4 shrink-0 text-success"
                      />
                    ) : active ? (
                      <span className="mt-0.5 size-4 shrink-0 animate-spin rounded-full border-2 border-white/25 border-t-brand-bright" />
                    ) : (
                      <span className="mt-0.5 size-4 shrink-0 rounded-full border border-white/20" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/60">
                        {step.sub}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        )}

        {order.status === "ALMOST_READY" && (
          <div className="surface-brand mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15">
                <HugeiconsIcon icon={FireIcon} className="size-5 text-white" />
              </span>
              <div>
                <p className="font-heading text-lg font-bold text-white">
                  Almost ready — head toward {order.cafeName}!
                </p>
                <p className="mt-0.5 text-sm text-white/85">
                  Your order will hit the pickup window in about 5 minutes. Have
                  your QR code ready.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white px-4 py-1.5 font-mono text-sm font-bold text-obsidian">
              {order.pickupCode}
            </span>
          </div>
        )}

        {order.status === "READY" && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-success-soft p-5 ring-1 ring-success/30">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success text-white">
                <HugeiconsIcon
                  icon={CheckmarkCircle02Icon}
                  className="size-5"
                />
              </span>
              <div>
                <p className="font-heading text-lg font-bold text-foreground">
                  Your food is ready for pickup!
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Show your QR code or 6-character code{" "}
                  <strong className="font-mono text-foreground">
                    {order.pickupCode}
                  </strong>{" "}
                  at the {order.cafeName} counter.
                </p>
              </div>
            </div>
            <Badge variant="success" size="lg">
              Ready at counter
            </Badge>
          </div>
        )}

        {order.status === "REJECTED" && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-destructive-soft p-5 text-destructive ring-1 ring-destructive/30">
            <div className="flex items-start gap-3">
              <HugeiconsIcon
                icon={Alert02Icon}
                className="mt-0.5 size-5 shrink-0"
              />
              <div>
                <p className="font-heading text-base font-bold">
                  Payment proof rejected by {order.cafeName}
                </p>
                <p className="mt-0.5 text-sm opacity-90">
                  {order.rejectionReason ??
                    "Transfer details did not match. Please upload a valid receipt screenshot."}
                </p>
              </div>
            </div>
            <Button
              variant="destructive"
              onClick={() => router.push(`/orders/${order.id}/pay`)}
            >
              Re-upload Payment Proof
            </Button>
          </div>
        )}

        {order.status === "CANCELLED" && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-wash p-5 ring-1 ring-border">
            <div>
              <p className="font-heading text-base font-semibold">
                Order cancelled
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {order.cancelReason ?? "This order was cancelled."} No
                commission fee was billed.
              </p>
            </div>
            <Button
              variant="ink"
              onClick={() => {
                reorderToTray(order)
                setCartOpen(true)
              }}
            >
              Reorder items to tray
            </Button>
          </div>
        )}

        {/* Main Grid: Left (Stepper, ETA, Verification Receipt, Items, Reviews) & Right (QR Code + Push Opt-In) */}
        <div className="grid items-start gap-7 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* Progress Stepper */}
            {!isTerminalIssue && (
              <Card className="space-y-5 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">
                      Live order progress
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {order.status === "COMPLETED"
                        ? `Picked up at ${formatEatTime(order.completedAt ?? order.createdAt)} EAT`
                        : isPaymentVerified
                          ? `Verified at ${formatEatTime(order.confirmedAt ?? order.createdAt)} EAT · Queue #${order.queuePosition}`
                          : "Awaiting payment verification"}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-primary">
                    {progressValue}%
                  </span>
                </div>

                <Progress value={progressValue} />

                <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {TRACKER_STEPS.map((step, index) => {
                    const isDone = currentStepIdx > index
                    const isCurrent = currentStepIdx === index
                    return (
                      <li
                        key={step.status}
                        className={cn(
                          "rounded-[var(--radius-inner)] p-3 transition",
                          isCurrent
                            ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                            : isDone
                              ? "bg-success-soft/75 text-foreground"
                              : "bg-wash text-muted-foreground"
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[10px] font-bold opacity-75">
                            0{index + 1}
                          </span>
                          {isDone ? (
                            <HugeiconsIcon
                              icon={CheckmarkCircle02Icon}
                              className="size-4 text-success"
                            />
                          ) : isCurrent ? (
                            <span className="size-2 rounded-full bg-brand-bright" />
                          ) : null}
                        </div>
                        <p className="mt-1.5 font-heading text-xs font-semibold">
                          {step.label}
                        </p>
                        <p
                          className={cn(
                            "mt-0.5 text-[11px]",
                            isCurrent ? "text-white/70" : "opacity-75"
                          )}
                        >
                          {step.hint}
                        </p>
                      </li>
                    )
                  })}
                </ol>
              </Card>
            )}

            {/* Live ETA & Queue Card */}
            {!isTerminalIssue && order.status !== "AWAITING_PAYMENT" && (
              <div className="surface-dark grid gap-4 p-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-white/55">
                    {order.status === "READY"
                      ? "Pickup status"
                      : order.status === "COMPLETED"
                        ? "Completed"
                        : "Estimated countdown"}
                  </p>
                  <p className="numeral mt-1 text-3xl text-white">
                    {order.status === "READY"
                      ? "Ready Now"
                      : order.status === "COMPLETED"
                        ? "Served"
                        : formatEtaCountdown(order.estimatedReadyAt, nowMs)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-white/55">Target ready time</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-brand-bright">
                    {order.pickupMode === "SCHEDULED" &&
                    order.scheduledTimeLabel
                      ? order.scheduledTimeLabel
                      : `${formatEatTime(order.estimatedReadyAt)} EAT`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/55">
                    Prep ~{order.basePrepMinutes}m + Queue ~
                    {order.queueDelayMinutes}m
                  </p>
                </div>

                <div>
                  <p className="text-xs text-white/55">Kitchen queue</p>
                  <p className="numeral mt-1 text-2xl text-white">
                    #{order.queuePosition}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/55">
                    {order.queuePosition <= 1
                      ? "Up next at the stove"
                      : `${order.queuePosition - 1} order(s) ahead`}
                  </p>
                </div>
              </div>
            )}

            {/* Verified Payment Receipt Card */}
            {order.paymentProof && (
              <Card className="space-y-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "grid size-10 place-items-center rounded-2xl",
                        isPaymentVerified
                          ? "bg-success-soft text-success"
                          : "bg-info-soft text-info"
                      )}
                    >
                      <HugeiconsIcon
                        icon={
                          isPaymentVerified
                            ? CheckmarkCircle02Icon
                            : ReceiptDollarIcon
                        }
                        className="size-5"
                      />
                    </span>
                    <div>
                      <h2 className="text-base font-semibold">
                        {isPaymentVerified
                          ? "Payment verified & settled in queue"
                          : "Submitted payment proof"}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {isPaymentVerified && order.paymentProof.verifiedAt
                          ? `Verified by ${order.paymentProof.verifiedByLabel ?? "Cafe Cashier"} at ${formatEatTime(order.paymentProof.verifiedAt)} EAT`
                          : `Submitted at ${formatEatTime(order.paymentProof.submittedAt)} EAT`}
                      </p>
                    </div>
                  </div>

                  {isPaymentVerified && (
                    <Badge variant="success" size="sm">
                      Verified Paid
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 rounded-[var(--radius-inner)] bg-wash p-4">
                  <button
                    type="button"
                    onClick={() => setReceiptModalOpen(true)}
                    className="group relative size-20 shrink-0 overflow-hidden rounded-2xl bg-card ring-1 ring-border transition hover:ring-primary"
                    title="Click to enlarge receipt screenshot"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={order.paymentProof.screenshotDataUrl}
                      alt="Submitted payment receipt"
                      className="size-full object-cover transition group-hover:scale-105"
                    />
                  </button>

                  <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="text-muted-foreground">Provider</dt>
                      <dd className="mt-0.5 font-semibold text-foreground">
                        {order.paymentProof.providerName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Transaction ref</dt>
                      <dd className="mt-0.5 font-mono font-bold text-foreground">
                        {order.paymentProof.transactionReference}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Amount paid</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-foreground">
                        {formatEtbAmount(order.totalSantim, true)}
                      </dd>
                    </div>
                  </dl>
                </div>
              </Card>
            )}

            {/* Post-Completion Verified Food Review */}
            {order.status === "COMPLETED" && (
              <Card className="space-y-5 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="brand" size="sm">
                      <HugeiconsIcon icon={SparklesIcon} className="size-3" />
                      Verified Pickup Review
                    </Badge>
                    <h2 className="mt-2 text-xl font-semibold">
                      Rate your food from {order.cafeName}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Your verified rating helps other students and teachers
                      compare dishes across campus.
                    </p>
                  </div>
                </div>

                {reviewError && (
                  <div className="rounded-2xl bg-destructive-soft px-4 py-2.5 text-xs font-medium text-destructive">
                    {reviewError}
                  </div>
                )}

                <div className="space-y-4">
                  {order.items.map((item) => {
                    const savedReview = order.reviews.find(
                      (r) => r.menuItemId === item.menuItemId
                    )
                    const currentRating =
                      draftRatings[item.menuItemId] ?? savedReview?.rating ?? 5
                    const currentComment =
                      draftComments[item.menuItemId] ??
                      savedReview?.comment ??
                      ""
                    const justSaved = reviewSavedItemId === item.menuItemId

                    return (
                      <div
                        key={item.menuItemId}
                        className="space-y-3 rounded-[var(--radius-inner)] bg-wash p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <FoodImage
                              src={item.imageUrl}
                              alt={item.title}
                              seed={item.menuItemId}
                              categorySlug={item.categorySlug}
                              showIcon={false}
                              className="size-12 shrink-0 rounded-xl"
                            />
                            <div>
                              <p className="font-heading text-sm font-semibold">
                                {item.title}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.quantity}× ordered
                              </p>
                            </div>
                          </div>

                          {savedReview && (
                            <Badge variant="success" size="sm">
                              <HugeiconsIcon
                                icon={Tick02Icon}
                                className="size-3"
                              />
                              Rated {savedReview.rating}★
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              aria-label={`Rate ${star} stars for ${item.title}`}
                              onClick={() =>
                                setDraftRatings((prev) => ({
                                  ...prev,
                                  [item.menuItemId]: star,
                                }))
                              }
                              className="rounded-full p-1 transition hover:scale-110"
                            >
                              <HugeiconsIcon
                                icon={StarIcon}
                                className={cn(
                                  "size-6",
                                  star <= currentRating
                                    ? "fill-chart-2 text-chart-2"
                                    : "text-border"
                                )}
                              />
                            </button>
                          ))}
                          <span className="ml-2 text-xs font-medium text-muted-foreground">
                            {currentRating} / 5
                          </span>
                        </div>

                        <Textarea
                          value={currentComment}
                          onChange={(e) =>
                            setDraftComments((prev) => ({
                              ...prev,
                              [item.menuItemId]: e.target.value,
                            }))
                          }
                          placeholder="How was the portion, spice level, and prep speed?"
                          className="min-h-20 bg-card"
                          maxLength={500}
                        />

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-success">
                            {justSaved ? "Verified review saved!" : ""}
                          </span>
                          <Button
                            type="button"
                            variant="ink"
                            size="sm"
                            onClick={() => handleSaveReview(item.menuItemId)}
                          >
                            {savedReview ? "Update review" : "Submit review"}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            )}

            {/* Order Items & Fee Breakdown */}
            <Card className="space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Order summary</h2>
                <span className="text-xs text-muted-foreground">
                  {order.customerName} ·{" "}
                  <span className="font-mono">{order.customerPhone}</span>
                </span>
              </div>

              <ul className="space-y-2.5">
                {order.items.map((item) => (
                  <li
                    key={item.menuItemId}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-wash px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <FoodImage
                        src={item.imageUrl}
                        alt={item.title}
                        seed={item.menuItemId}
                        categorySlug={item.categorySlug}
                        showIcon={false}
                        className="size-11 shrink-0 rounded-xl"
                      />
                      <div>
                        <p className="text-sm font-medium">
                          {item.quantity}× {item.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatEtbAmount(item.unitPriceSantim)} each
                        </p>
                      </div>
                    </div>
                    <PriceTag santim={item.lineTotalSantim} size="sm" />
                  </li>
                ))}
              </ul>

              {order.customerNotes && (
                <div className="rounded-2xl bg-brand-soft/60 px-4 py-3 text-xs text-brand-soft-foreground">
                  <strong>Kitchen note:</strong> {order.customerNotes}
                </div>
              )}

              <Separator />

              <dl className="space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <dt>Food subtotal</dt>
                  <dd className="font-mono tabular-nums text-foreground">
                    {formatEtbAmount(order.subtotalSantim, true)}
                  </dd>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <dt>ontime.et service fee</dt>
                  <dd className="font-mono tabular-nums text-foreground">
                    {order.customerFeeSantim === 0
                      ? "0.00 ETB (Covered by cafe)"
                      : formatEtbAmount(order.customerFeeSantim, true)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-border pt-2.5 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>
                    <PriceTag santim={order.totalSantim} size="md" showDecimals />
                  </dd>
                </div>
              </dl>

              {canCancel && (
                <div className="flex justify-end pt-1">
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button variant="outline" size="sm">
                          Cancel order
                        </Button>
                      }
                    />
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Cancel order {order.orderNumber}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Since payment is not confirmed yet, you can cancel
                          freely with zero commission charge.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep order</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => cancelOrder(order.id)}
                        >
                          Confirm cancellation
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </Card>
          </div>

          {/* Right Column: QR Code Card + Web Push Card + Preview Controls */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
            {/* Pickup QR Code & 6-Char Code Card */}
            <Card className="items-center space-y-5 p-6 text-center sm:p-7">
              <div className="flex w-full items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <HugeiconsIcon icon={QrCodeIcon} className="size-4" />
                  Counter Pickup Pass
                </span>
                {isQrUnlocked ? (
                  <Badge variant="success" size="sm">
                    Active QR
                  </Badge>
                ) : (
                  <Badge variant="warning" size="sm">
                    Locked until verified
                  </Badge>
                )}
              </div>

              <div
                className={cn(
                  "relative grid place-items-center rounded-[var(--radius-card)] bg-white p-5 shadow-[var(--shadow-card)] ring-1 ring-border transition",
                  !isQrUnlocked && "opacity-45 grayscale"
                )}
              >
                <PickupQrCode value={order.qrToken} size={196} />
                {!isQrUnlocked && (
                  <div className="absolute inset-0 grid place-items-center rounded-[var(--radius-card)] bg-background/55 backdrop-blur-[2px]">
                    <span className="rounded-full bg-ink-surface px-4 py-1.5 text-xs font-semibold text-white shadow-[var(--shadow-pop)]">
                      {order.status === "PAYMENT_SUBMITTED"
                        ? "Unlocking on verification…"
                        : "Pay to unlock QR"}
                    </span>
                  </div>
                )}
              </div>

              <div className="w-full space-y-2 rounded-[var(--radius-inner)] bg-wash p-4">
                <p className="text-xs text-muted-foreground">
                  6-character fallback code
                </p>
                <div className="flex items-center justify-center gap-3">
                  <span className="font-mono text-3xl font-bold tracking-[0.12em] text-foreground">
                    {order.pickupCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyPickupCode(order.pickupCode)}
                    aria-label="Copy pickup code"
                    className="grid size-9 place-items-center rounded-full bg-card text-foreground shadow-[var(--shadow-pop)] transition hover:bg-ink-surface hover:text-ink-foreground"
                  >
                    <HugeiconsIcon
                      icon={copiedCode ? Tick02Icon : Copy01Icon}
                      className="size-4"
                    />
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Show this QR code or tell the cashier{" "}
                  <strong className="font-mono text-foreground">
                    {order.pickupCode}
                  </strong>{" "}
                  at the {order.cafeName} counter.
                </p>
              </div>
            </Card>

            {/* Web Push Opt-In Card */}
            <Card className="space-y-3 p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground">
                  <HugeiconsIcon
                    icon={Notification01Icon}
                    className="size-5"
                  />
                </span>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold">
                    5-minute &ldquo;Almost Ready&rdquo; alerts
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    Enable alerts so we notify you 5 minutes before your food is
                    ready at {order.cafeName}.
                  </p>
                </div>
              </div>

              {pushStatus === "enabled" ? (
                <div className="flex items-center gap-2 rounded-2xl bg-success-soft px-3.5 py-2.5 text-xs font-semibold text-success">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-4"
                  />
                  Alerts enabled for {order.orderNumber}
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={handleEnableAlerts}
                >
                  <HugeiconsIcon
                    icon={Notification01Icon}
                    className="size-4"
                  />
                  {pushStatus === "denied"
                    ? "Browser blocked push — use live tracker alerts"
                    : "Enable pickup alerts"}
                </Button>
              )}
            </Card>

            {/* Discreet Interactive Kitchen Preview Controls */}
            {!isTerminalIssue && order.status !== "COMPLETED" && (
              <Card variant="tile" className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <HugeiconsIcon
                      icon={Shield01Icon}
                      className="size-3.5 text-primary"
                    />
                    Preview: Cafe Kitchen Controls
                  </span>
                  <button
                    type="button"
                    onClick={() => setAutoProgress((prev) => !prev)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
                      autoProgress
                        ? "bg-primary text-primary-foreground"
                        : "bg-card text-muted-foreground ring-1 ring-border"
                    )}
                  >
                    {autoProgress ? "Auto-sim: ON" : "Auto-sim: OFF"}
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Temporary preview controls to step through the cafe
                  dashboard lifecycle locally:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {order.status === "PAYMENT_SUBMITTED" && (
                    <>
                      <Button
                        type="button"
                        variant="brand"
                        size="xs"
                        onClick={() => verifyOrderPayment(order.id)}
                      >
                        Approve payment
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="xs"
                        onClick={() =>
                          rejectOrderPayment(
                            order.id,
                            "Transaction reference could not be matched in SMS log"
                          )
                        }
                      >
                        Simulate reject
                      </Button>
                    </>
                  )}
                  {order.status === "CONFIRMED" && (
                    <Button
                      type="button"
                      variant="ink"
                      size="xs"
                      onClick={() => advanceOrderStatus(order.id, "PREPARING")}
                    >
                      Start Preparing
                    </Button>
                  )}
                  {order.status === "PREPARING" && (
                    <Button
                      type="button"
                      variant="ink"
                      size="xs"
                      onClick={() =>
                        advanceOrderStatus(order.id, "ALMOST_READY")
                      }
                    >
                      Almost Ready (5 min)
                    </Button>
                  )}
                  {(order.status === "PREPARING" ||
                    order.status === "ALMOST_READY") && (
                    <Button
                      type="button"
                      variant="brand"
                      size="xs"
                      onClick={() => advanceOrderStatus(order.id, "READY")}
                    >
                      Mark Ready
                    </Button>
                  )}
                  {order.status === "READY" && (
                    <Button
                      type="button"
                      variant="brand"
                      size="xs"
                      onClick={() => advanceOrderStatus(order.id, "COMPLETED")}
                    >
                      <HugeiconsIcon icon={Store01Icon} className="size-3" />
                      Verify QR &amp; Complete
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </aside>
        </div>
      </main>

      {/* Enlarged Receipt Preview Modal */}
      {order.paymentProof && (
        <Dialog open={receiptModalOpen} onOpenChange={setReceiptModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Payment Proof · {order.orderNumber}</DialogTitle>
              <DialogDescription>
                {order.paymentProof.providerName} · Ref{" "}
                {order.paymentProof.transactionReference}
              </DialogDescription>
            </DialogHeader>
            <div className="overflow-hidden rounded-2xl bg-wash ring-1 ring-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={order.paymentProof.screenshotDataUrl}
                alt="Full payment receipt"
                className="max-h-[460px] w-full object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      <SiteFooter />
    </div>
  )
}
