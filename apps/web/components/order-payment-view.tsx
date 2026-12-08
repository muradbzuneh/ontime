"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
  submitOrderPaymentProofSchema,
} from "@workspace/shared"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BankIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Copy01Icon,
  Delete02Icon,
  Image01Icon,
  Shield01Icon,
  SmartPhone01Icon,
  SparklesIcon,
  Tick02Icon,
  Upload04Icon,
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
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { PriceTag, formatEtbAmount } from "@workspace/ui/components/price-tag"
import { OrderStatusBadge } from "@workspace/ui/components/status-badge"
import { cn } from "@workspace/ui/lib/utils"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useStorefront } from "@/components/storefront-provider"
import {
  generateSampleReceiptDataUrl,
  getCafeBankAccounts,
} from "@/lib/orders"

function formatCountdown(msRemaining: number): string {
  const clamped = Math.max(0, Math.floor(msRemaining / 1000))
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function OrderPaymentView({ orderId }: { orderId: string }) {
  const router = useRouter()
  const {
    ordersHydrated,
    getOrderById,
    submitPaymentProof,
    cancelOrder,
  } = useStorefront()

  const order = getOrderById(orderId)
  const bankAccounts = React.useMemo(
    () => (order ? getCafeBankAccounts(order.cafeId) : []),
    [order]
  )

  const [selectedBankId, setSelectedBankId] = React.useState("")
  const [transactionReference, setTransactionReference] = React.useState("")
  const [screenshotDataUrl, setScreenshotDataUrl] = React.useState("")
  const [screenshotName, setScreenshotName] = React.useState("")
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [submittingStep, setSubmittingStep] = React.useState<
    null | "uploading" | "checking" | "notifying"
  >(null)
  const [nowMs, setNowMs] = React.useState(() => Date.now())

  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (bankAccounts.length > 0 && !selectedBankId) {
      setSelectedBankId(bankAccounts[0]!.id)
    }
  }, [bankAccounts, selectedBankId])

  React.useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  function handleCopy(key: string, text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text)
    }
    setCopiedKey(key)
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev))
    }, 1800)
  }

  function processFile(file: File) {
    setError(null)
    if (
      !ALLOWED_UPLOAD_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
      )
    ) {
      setError("Please upload a PNG, JPG, or WEBP screenshot.")
      return
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setError("Screenshot must be 5 MB or smaller.")
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setScreenshotDataUrl(reader.result)
        setScreenshotName(file.name)
      }
    }
    reader.readAsDataURL(file)
  }

  function handleAttachSampleReceipt() {
    if (!order) return
    const bank =
      bankAccounts.find((b) => b.id === selectedBankId) ?? bankAccounts[0]
    const randomDigits = String(Math.floor(100000 + Math.random() * 899999))
    const sampleRef =
      bank?.shortBadge === "Telebirr"
        ? `TXN-${randomDigits}`
        : `FT26341${randomDigits.slice(0, 5)}`
    const dataUrl = generateSampleReceiptDataUrl({
      providerName: bank?.providerName ?? "Telebirr",
      accountNumber: bank?.accountNumberOrPhone ?? "0911223344",
      amountEtb: formatEtbAmount(order.totalSantim, true),
      reference: sampleRef,
      cafeName: order.cafeName,
    })
    setScreenshotDataUrl(dataUrl)
    setScreenshotName(`${bank?.shortBadge.toLowerCase() ?? "payment"}-receipt.svg`)
    if (!transactionReference.trim()) {
      setTransactionReference(sampleRef)
    }
    setError(null)
  }

  function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault()
    if (!order) return
    setError(null)

    const parsed = submitOrderPaymentProofSchema.safeParse({
      cafeBankAccountId: selectedBankId,
      transactionReference,
      screenshotUrl: screenshotDataUrl,
    })

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Please attach your receipt screenshot and transaction reference."
      )
      return
    }

    setSubmittingStep("uploading")
    window.setTimeout(() => setSubmittingStep("checking"), 420)
    window.setTimeout(() => setSubmittingStep("notifying"), 850)
    window.setTimeout(() => {
      submitPaymentProof({
        orderId: order.id,
        cafeBankAccountId: parsed.data.cafeBankAccountId,
        transactionReference: parsed.data.transactionReference,
        screenshotDataUrl: parsed.data.screenshotUrl,
      })
      router.push(`/orders/${order.id}`)
    }, 1250)
  }

  if (!ordersHydrated) {
    return (
      <div className="flex min-h-dvh flex-col">
        <SiteHeader activeNav="orders" />
        <main className="container-page flex flex-1 items-center justify-center py-20">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="size-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
            Loading payment instructions…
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
                  We couldn&apos;t find this order in your session. Start a new
                  tray or check your order history.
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

  const canSubmitPayment =
    order.status === "AWAITING_PAYMENT" || order.status === "REJECTED"
  const expiresAtMs = new Date(order.paymentExpiresAt).getTime()
  const msRemaining = Math.max(0, expiresAtMs - nowMs)
  const isUrgent = msRemaining > 0 && msRemaining < 180_000
  const amountText = (order.totalSantim / 100).toFixed(2)
  const selectedBank =
    bankAccounts.find((b) => b.id === selectedBankId) ?? bankAccounts[0]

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
                <BreadcrumbPage>{order.orderNumber} Payment</BreadcrumbPage>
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

        {/* Step Indicator */}
        <div className="mb-8 flex flex-wrap items-center gap-2 sm:gap-3">
          {[
            { num: "01", label: "Review & Pickup", done: true, active: false },
            { num: "02", label: "Direct Payment", done: false, active: true },
            {
              num: "03",
              label: "Live Verification & QR",
              done: false,
              active: false,
            },
          ].map((step, index) => (
            <React.Fragment key={step.num}>
              <div
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold",
                  step.active
                    ? "bg-ink-surface text-ink-foreground shadow-[var(--shadow-pop)]"
                    : step.done
                      ? "bg-success-soft text-success"
                      : "bg-card text-muted-foreground ring-1 ring-border"
                )}
              >
                {step.done ? (
                  <HugeiconsIcon icon={Tick02Icon} className="size-3.5" />
                ) : (
                  <span className="font-mono text-[11px] opacity-75">
                    {step.num}
                  </span>
                )}
                <span>{step.label}</span>
              </div>
              {index < 2 && (
                <span className="hidden h-px w-6 bg-border sm:inline-block" />
              )}
            </React.Fragment>
          ))}
        </div>

        {!canSubmitPayment ? (
          <Card className="mx-auto max-w-2xl space-y-5 p-7 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-muted-foreground">
                  {order.orderNumber}
                </p>
                <h1 className="mt-1 text-2xl">
                  Payment already submitted for this order
                </h1>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              Track live verification, kitchen prep progress, and your pickup QR
              code on the order tracker screen.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="brand"
                size="lg"
                onClick={() => router.push(`/orders/${order.id}`)}
              >
                Open Live Order Tracker
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={() => router.push("/orders")}>
                Back to orders
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid items-start gap-7 lg:grid-cols-12">
            {/* Left Column: Transfer Instructions & Bank Details */}
            <div className="space-y-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {order.orderNumber}
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <h1 className="mt-2 text-3xl sm:text-4xl">
                    Pay {order.cafeName} directly
                  </h1>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Transfer the exact ETB total using Telebirr or bank transfer,
                    then upload your screenshot for instant cashier
                    verification.
                  </p>
                </div>

                <div
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono text-sm font-bold shadow-[var(--shadow-pop)]",
                    isUrgent
                      ? "bg-destructive-soft text-destructive"
                      : "bg-warning-soft text-warning"
                  )}
                >
                  <HugeiconsIcon icon={Clock01Icon} className="size-4" />
                  <span>{formatCountdown(msRemaining)} left</span>
                </div>
              </div>

              {order.status === "REJECTED" && order.rejectionReason && (
                <div className="flex items-start gap-3 rounded-[var(--radius-inner)] bg-destructive-soft p-4 text-sm text-destructive">
                  <HugeiconsIcon
                    icon={Alert02Icon}
                    className="mt-0.5 size-5 shrink-0"
                  />
                  <div>
                    <p className="font-semibold">
                      Previous payment proof could not be verified
                    </p>
                    <p className="mt-0.5 text-xs opacity-90">
                      Reason: {order.rejectionReason}. Please upload a clearer
                      screenshot or double-check your reference number below.
                    </p>
                  </div>
                </div>
              )}

              {/* Exact Amount to Transfer Spotlight */}
              <div className="surface-dark relative overflow-hidden p-6">
                <div
                  className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full opacity-25 blur-3xl"
                  style={{ background: "var(--gradient-brand)" }}
                />
                <div className="relative flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-white/60">
                      Exact amount to transfer
                    </p>
                    <div className="mt-1.5 flex items-baseline gap-3">
                      <PriceTag
                        santim={order.totalSantim}
                        size="lg"
                        tone="light"
                        showDecimals
                      />
                    </div>
                    <p className="mt-2 text-xs text-white/65">
                      Include pickup code{" "}
                      <span className="font-mono font-bold text-brand-bright">
                        {order.pickupCode}
                      </span>{" "}
                      in your transfer remark if supported.
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="white"
                    size="sm"
                    onClick={() => handleCopy("amount", amountText)}
                  >
                    <HugeiconsIcon
                      icon={copiedKey === "amount" ? Tick02Icon : Copy01Icon}
                      className="size-4"
                    />
                    {copiedKey === "amount" ? "Copied ETB" : "Copy amount"}
                  </Button>
                </div>
              </div>

              {/* Cafe Bank Accounts */}
              <Card className="space-y-4 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">
                      1. Choose {order.cafeName}&apos;s account
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Tap an account to select it and copy the number.
                    </p>
                  </div>
                  <Badge variant="secondary" size="sm">
                    {bankAccounts.length} active
                  </Badge>
                </div>

                <div className="space-y-3">
                  {bankAccounts.map((account) => {
                    const isSelected = selectedBankId === account.id
                    const isCopied = copiedKey === account.id
                    return (
                      <div
                        key={account.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedBankId(account.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            setSelectedBankId(account.id)
                          }
                        }}
                        className={cn(
                          "rounded-[var(--radius-inner)] p-4 transition",
                          isSelected
                            ? "bg-brand-soft/60 ring-2 ring-primary"
                            : "bg-wash ring-1 ring-transparent hover:ring-border"
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span
                              className={cn(
                                "grid size-10 shrink-0 place-items-center rounded-2xl",
                                isSelected
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-card text-foreground"
                              )}
                            >
                              <HugeiconsIcon
                                icon={
                                  account.shortBadge === "Telebirr"
                                    ? SmartPhone01Icon
                                    : BankIcon
                                }
                                className="size-5"
                              />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-heading text-sm font-semibold">
                                  {account.providerName}
                                </span>
                                <Badge
                                  variant={isSelected ? "brand" : "secondary"}
                                  size="sm"
                                >
                                  {account.shortBadge}
                                </Badge>
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                Account name: {account.accountHolderName}
                              </p>
                              <p className="mt-2 font-mono text-lg font-bold tracking-wide text-foreground">
                                {account.accountNumberOrPhone}
                              </p>
                              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                                {account.instructions}
                              </p>
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant={isCopied ? "ink" : "outline"}
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedBankId(account.id)
                              handleCopy(
                                account.id,
                                account.accountNumberOrPhone
                              )
                            }}
                          >
                            <HugeiconsIcon
                              icon={isCopied ? Tick02Icon : Copy01Icon}
                              className="size-3.5"
                            />
                            {isCopied ? "Copied!" : "Copy"}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            </div>

            {/* Right Column: Upload Screenshot & Submit Verification */}
            <form
              onSubmit={handleSubmitProof}
              className="space-y-4 lg:sticky lg:top-24 lg:col-span-5"
            >
              <Card className="space-y-5 p-5 sm:p-6">
                <div>
                  <h2 className="text-lg font-semibold">
                    2. Upload payment proof
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Paying to{" "}
                    <strong className="text-foreground">
                      {selectedBank?.providerName}
                    </strong>{" "}
                    ({selectedBank?.accountNumberOrPhone})
                  </p>
                </div>

                {/* Screenshot Dropzone / Preview */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Transfer screenshot</Label>
                    <button
                      type="button"
                      onClick={handleAttachSampleReceipt}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-soft-foreground transition hover:bg-primary hover:text-primary-foreground"
                    >
                      <HugeiconsIcon icon={SparklesIcon} className="size-3" />
                      Use sample receipt
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) processFile(file)
                    }}
                  />

                  {screenshotDataUrl ? (
                    <div className="relative overflow-hidden rounded-[var(--radius-inner)] bg-wash p-3 ring-1 ring-border">
                      <div className="flex items-center gap-3">
                        <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-card ring-1 ring-border">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={screenshotDataUrl}
                            alt="Uploaded payment receipt preview"
                            className="size-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                            <HugeiconsIcon
                              icon={CheckmarkCircle02Icon}
                              className="size-3.5"
                            />
                            Receipt ready for verification
                          </span>
                          <p className="mt-1 truncate font-mono text-xs text-muted-foreground">
                            {screenshotName || "payment-screenshot.png"}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="text-xs font-semibold text-primary hover:underline"
                            >
                              Replace image
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setScreenshotDataUrl("")
                                setScreenshotName("")
                              }}
                              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                            >
                              <HugeiconsIcon
                                icon={Delete02Icon}
                                className="size-3"
                              />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          fileInputRef.current?.click()
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setIsDragging(true)
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault()
                        setIsDragging(false)
                        const file = e.dataTransfer.files?.[0]
                        if (file) processFile(file)
                      }}
                      className={cn(
                        "flex cursor-pointer flex-col items-center justify-center rounded-[var(--radius-inner)] border-2 border-dashed px-4 py-8 text-center transition",
                        isDragging
                          ? "border-primary bg-brand-soft/40"
                          : "border-border bg-wash/70 hover:border-primary/50 hover:bg-wash"
                      )}
                    >
                      <span className="grid size-12 place-items-center rounded-full bg-card text-primary shadow-[var(--shadow-pop)]">
                        <HugeiconsIcon
                          icon={Upload04Icon}
                          className="size-5"
                        />
                      </span>
                      <p className="mt-3 font-heading text-sm font-semibold">
                        Tap or drop payment screenshot
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <HugeiconsIcon icon={Image01Icon} className="size-3.5" />
                        PNG, JPG, or WEBP up to 5 MB
                      </p>
                    </div>
                  )}
                </div>

                {/* Transaction Reference */}
                <div className="space-y-1.5">
                  <Label htmlFor="txn-ref">
                    Transaction reference / FT number
                  </Label>
                  <Input
                    id="txn-ref"
                    value={transactionReference}
                    onChange={(e) =>
                      setTransactionReference(e.target.value.toUpperCase())
                    }
                    placeholder="e.g. TXN-904182 or FT26341K9M2P"
                    className="font-mono uppercase"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Found in your Telebirr or CBE confirmation SMS.
                  </p>
                </div>

                {error && (
                  <div className="rounded-2xl bg-destructive-soft px-4 py-3 text-xs font-medium text-destructive">
                    {error}
                  </div>
                )}

                {submittingStep ? (
                  <div className="space-y-2.5 rounded-[var(--radius-inner)] bg-ink-surface p-4 text-xs text-white">
                    {[
                      {
                        key: "uploading",
                        label: "Encrypting & uploading receipt screenshot",
                      },
                      {
                        key: "checking",
                        label: "Matching FT reference & ETB amount",
                      },
                      {
                        key: "notifying",
                        label: `Notifying ${order.cafeName} cashier`,
                      },
                    ].map((stage, idx) => {
                      const stageIndex =
                        submittingStep === "uploading"
                          ? 0
                          : submittingStep === "checking"
                            ? 1
                            : 2
                      const done = idx < stageIndex
                      const active = idx === stageIndex
                      return (
                        <div key={stage.key} className="flex items-center gap-2.5">
                          {done ? (
                            <HugeiconsIcon
                              icon={CheckmarkCircle02Icon}
                              className="size-4 text-success"
                            />
                          ) : active ? (
                            <span className="size-4 animate-spin rounded-full border-2 border-white/25 border-t-brand-bright" />
                          ) : (
                            <span className="size-4 rounded-full border border-white/20" />
                          )}
                          <span
                            className={cn(
                              active || done ? "text-white" : "text-white/45"
                            )}
                          >
                            {stage.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <Button
                    type="submit"
                    variant="brand"
                    size="lg"
                    className="w-full"
                  >
                    Submit Payment Proof
                    <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                  </Button>
                )}

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <HugeiconsIcon
                      icon={Shield01Icon}
                      className="size-3.5 text-success"
                    />
                    {order.items.length} item(s) ·{" "}
                    {formatEtbAmount(order.totalSantim, true)}
                  </span>

                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <button
                          type="button"
                          className="font-medium text-muted-foreground transition hover:text-destructive"
                        />
                      }
                    >
                      Cancel order
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Cancel order {order.orderNumber}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Unpaid orders can be cancelled anytime before payment
                          is confirmed. No commission is charged.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep order</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => {
                            cancelOrder(order.id)
                            router.push(`/orders/${order.id}`)
                          }}
                        >
                          Yes, cancel order
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </Card>
            </form>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
