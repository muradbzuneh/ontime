"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  QrCodeIcon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { CafeWorkspace } from "@/components/cafe-workspace"
import { cn } from "@workspace/ui/lib/utils"

type PickupOrder = {
  code: string
  id: string
  customer: string
  initials: string
  items: string[]
  total: string
  pickup: string
  status: "ready" | "preparing" | "served"
}
const INITIAL_ORDERS: PickupOrder[] = [
  {
    code: "F2C6AJ",
    id: "ON-2476",
    customer: "Dawit Girma",
    initials: "DG",
    items: ["Pasta be siga", "Mango juice"],
    total: "ETB 295.00",
    pickup: "12:20 PM",
    status: "ready",
  },
  {
    code: "K7M2QX",
    id: "ON-2481",
    customer: "Samrawit Bekele",
    initials: "SB",
    items: ["Special firfir", "Macchiato"],
    total: "ETB 185.00",
    pickup: "12:30 PM",
    status: "preparing",
  },
  {
    code: "R9N4WD",
    id: "ON-2478",
    customer: "Hana Alemu",
    initials: "HA",
    items: ["Shiro wot", "Injera"],
    total: "ETB 165.00",
    pickup: "12:25 PM",
    status: "ready",
  },
]

export function CafeScanner() {
  const [code, setCode] = React.useState("")
  const [orders, setOrders] = React.useState(INITIAL_ORDERS)
  const [cameraState, setCameraState] = React.useState<
    "idle" | "active" | "error"
  >("idle")
  const [cameraMessage, setCameraMessage] = React.useState("")
  const [cameraStream, setCameraStream] = React.useState<MediaStream | null>(
    null
  )
  const [message, setMessage] = React.useState("")
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const matched = orders.find(
    (order) => order.code === code && order.status !== "served"
  )

  React.useEffect(() => {
    if (videoRef.current && cameraStream)
      videoRef.current.srcObject = cameraStream
  }, [cameraStream])

  React.useEffect(
    () => () => cameraStream?.getTracks().forEach((track) => track.stop()),
    [cameraStream]
  )

  async function toggleCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop())
      setCameraStream(null)
      setCameraState("idle")
      setCameraMessage("")
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("error")
      setCameraMessage(
        "Camera access is not available in this browser. Enter the pickup code below instead."
      )
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      })
      setCameraStream(stream)
      setCameraState("active")
      setCameraMessage(
        "Camera preview is active. Enter the code printed below the customer’s QR to verify pickup."
      )
    } catch {
      setCameraState("error")
      setCameraMessage(
        "Camera permission was not granted. You can still verify the pickup with its 6-character code."
      )
    }
  }

  function lookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(
      matched
        ? "Order found. Check the customer and items before serving."
        : "No active order found for that pickup code."
    )
  }

  function serveOrder() {
    if (!matched) return
    setOrders((current) =>
      current.map((order) =>
        order.code === matched.code ? { ...order, status: "served" } : order
      )
    )
    setMessage(`${matched.id} marked as served. Have a great day!`)
    setCode("")
  }

  const readyOrders = orders.filter((order) => order.status === "ready")

  return (
    <CafeWorkspace active="scan">
      <main className="mx-auto max-w-[1500px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 xl:px-10">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-primary">
            ORDER HANDOVER
          </div>
          <h1 className="mt-2 font-heading text-[36px] font-semibold tracking-[-0.045em]">
            Pickup scanner
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Verify the pickup code and hand the right order to its customer.
          </p>
        </div>
        <div className="mt-7 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="space-y-5">
            <Card className="overflow-hidden rounded-[var(--radius-card)] border-0 p-0 shadow-[var(--shadow-card)]">
              <div className="flex flex-col items-center bg-ink-surface px-5 py-8 text-center text-ink-foreground sm:px-10 sm:py-10">
                <div className="grid size-14 place-items-center rounded-[20px] bg-white/10 text-brand-bright">
                  <HugeiconsIcon
                    icon={QrCodeIcon}
                    className="size-7"
                    strokeWidth={1.7}
                  />
                </div>
                <h2 className="mt-4 font-heading text-2xl font-semibold">
                  Scan a pickup QR
                </h2>
                <p className="mt-1 max-w-[42ch] text-sm text-white/60">
                  Use your device camera, or look up the six-character code
                  shown on the customer&apos;s order.
                </p>
                <div className="mt-6 w-full max-w-[520px]">
                  {cameraState === "active" ? (
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-inner)] bg-black">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="size-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-[12%] rounded-[var(--radius-inner)] border-2 border-brand-bright/90 shadow-[0_0_0_999px_rgb(0_0_0/0.22)]" />
                      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1.5 text-[11px] text-white">
                        Camera preview · enter code below
                      </span>
                    </div>
                  ) : (
                    <div className="grid aspect-[4/3] place-items-center rounded-[var(--radius-inner)] border border-dashed border-white/20 bg-white/[0.04]">
                      <div>
                        <HugeiconsIcon
                          icon={QrCodeIcon}
                          className="mx-auto size-14 text-white/30"
                        />
                        <p className="mt-3 text-xs text-white/50">
                          Camera preview appears here
                        </p>
                      </div>
                    </div>
                  )}
                  <Button
                    variant="white"
                    className="mt-4"
                    onClick={toggleCamera}
                  >
                    {cameraStream ? "Stop camera" : "Start camera"}
                  </Button>
                  {cameraMessage && (
                    <p
                      className={cn(
                        "mt-3 text-xs",
                        cameraState === "error"
                          ? "text-warning"
                          : "text-white/60"
                      )}
                    >
                      {cameraMessage}
                    </p>
                  )}
                </div>
              </div>
              <div className="p-5 sm:p-7">
                <form onSubmit={lookup}>
                  <label
                    htmlFor="pickup-code"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    ENTER 6-CHARACTER PICKUP CODE
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="pickup-code"
                      autoComplete="off"
                      maxLength={6}
                      value={code}
                      onChange={(event) => {
                        setCode(
                          event.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, "")
                        )
                        setMessage("")
                      }}
                      placeholder="e.g. F2C6AJ"
                      className="h-12 min-w-0 flex-1 rounded-2xl bg-wash px-4 font-mono text-lg font-semibold tracking-[0.18em] outline-none placeholder:text-muted-foreground/50 focus:ring-4 focus:ring-primary/15"
                    />
                    <Button
                      type="submit"
                      variant="brand"
                      className="h-12 sm:px-7"
                    >
                      <HugeiconsIcon icon={Search01Icon} className="size-4" />
                      Find order
                    </Button>
                  </div>
                </form>
                {message && (
                  <p
                    role="status"
                    className={cn(
                      "mt-3 text-xs font-medium",
                      matched ? "text-success" : "text-muted-foreground"
                    )}
                  >
                    {message}
                  </p>
                )}
              </div>
            </Card>

            {matched && (
              <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-lift)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="grid size-11 place-items-center rounded-full bg-success-soft text-sm font-bold text-success">
                      {matched.initials}
                    </div>
                    <div>
                      <h2 className="font-heading text-xl font-semibold">
                        {matched.customer}
                      </h2>
                      <p className="font-mono text-xs text-muted-foreground">
                        {matched.id} · Paid
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-success-soft px-3 py-1.5 text-xs font-semibold text-success">
                    <HugeiconsIcon
                      icon={CheckmarkCircle02Icon}
                      className="mr-1 inline size-3.5"
                    />
                    Verified order
                  </span>
                </div>
                <div className="mt-5 rounded-[var(--radius-inner)] bg-wash p-4">
                  <div className="text-xs font-semibold text-muted-foreground">
                    ORDER ITEMS
                  </div>
                  <ul className="mt-2 space-y-2">
                    {matched.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-center justify-between text-sm"
                      >
                        <span>{item}</span>
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          className="size-4 text-success"
                        />
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-border pt-3 text-sm font-semibold">
                    <span>Total paid</span>
                    <span className="font-mono">{matched.total}</span>
                  </div>
                </div>
                {matched.status === "ready" ? (
                  <Button
                    variant="brand"
                    className="mt-4 w-full"
                    onClick={serveOrder}
                  >
                    Confirm handover{" "}
                    <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                  </Button>
                ) : (
                  <div className="mt-4 rounded-2xl bg-warning-soft px-4 py-3 text-xs font-medium text-warning">
                    This order is still being prepared. Please wait until it is
                    marked ready.
                  </div>
                )}
              </Card>
            )}
          </div>

          <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                  AT THE COUNTER
                </div>
                <h2 className="mt-1 font-heading text-xl font-semibold">
                  Ready to go
                </h2>
              </div>
              <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
                {readyOrders.length}
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {readyOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => {
                    setCode(order.code)
                    setMessage(
                      "Order found. Check the customer and items before serving."
                    )
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl bg-wash p-3 text-left transition hover:bg-brand-soft"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-xs font-bold shadow-[var(--shadow-pop)]">
                    {order.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">
                      {order.customer}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                      {order.id} · {order.pickup}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] font-semibold tracking-wider">
                    {order.code}
                  </span>
                </button>
              ))}
              {!readyOrders.length && (
                <p className="rounded-2xl bg-wash p-4 text-center text-xs text-muted-foreground">
                  No orders are waiting for pickup.
                </p>
              )}
            </div>
          </Card>
        </div>
      </main>
    </CafeWorkspace>
  )
}
