"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import type { OrderStatus, PickupMode } from "@workspace/shared"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  LockPasswordIcon,
  ShoppingBag01Icon,
  UserAdd01Icon,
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
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { FoodImage } from "@workspace/ui/components/food-artwork"
import { PriceTag } from "@workspace/ui/components/price-tag"
import { RatingStars } from "@workspace/ui/components/rating"
import { CartDrawer, type CartEntry } from "@/components/cart-drawer"
import { CompareTray } from "@/components/compare-tray"
import { authClient } from "@/lib/auth-client"
import {
  type CustomerOrder,
  type OrderPaymentProof,
  buildSeededOrders,
  createOrderFromTray,
  getCafeBankAccounts,
} from "@/lib/orders"
import {
  type CafeCardItem,
  type FoodCardItem,
  SAMPLE_CAFES,
  SAMPLE_FOODS,
} from "@/lib/ui-sample-data"

const CART_STORAGE_PREFIX = "ontime.web.cart.v1"
const ORDERS_STORAGE_PREFIX = "ontime.web.orders.v1"

interface PlaceOrderParams {
  pickupMode: PickupMode
  scheduledSlotIso?: string | null
  scheduledSlotLabel?: string | null
  customerName: string
  customerPhone: string
  customerNotes?: string
}

interface SubmitProofParams {
  orderId: string
  cafeBankAccountId: string
  transactionReference: string
  screenshotDataUrl: string
}

interface SubmitReviewParams {
  orderId: string
  menuItemId: string
  rating: number
  comment: string
}

interface StorefrontContextValue {
  cartEntries: CartEntry[]
  cartCount: number
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  pickupMode: PickupMode
  setPickupMode: (mode: PickupMode) => void
  activeCafe?: CafeCardItem
  compareIds: string[]
  openCompareDialog: () => void
  addToCart: (item: FoodCardItem, quantity?: number) => boolean
  updateQty: (foodId: string, delta: number) => void
  removeFromCart: (foodId: string) => void
  clearCart: () => void
  toggleCompare: (item: FoodCardItem) => void
  getCartQuantity: (foodId: string) => number
  orders: CustomerOrder[]
  ordersHydrated: boolean
  activeOrderCount: number
  latestActiveOrder?: CustomerOrder
  getOrderById: (orderId: string) => CustomerOrder | undefined
  placeOrder: (params: PlaceOrderParams) => CustomerOrder
  submitPaymentProof: (params: SubmitProofParams) => void
  verifyOrderPayment: (orderId: string) => void
  rejectOrderPayment: (orderId: string, reason: string) => void
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void
  cancelOrder: (orderId: string, reason?: string) => void
  submitOrderReview: (params: SubmitReviewParams) => void
  reorderToTray: (order: CustomerOrder) => void
}

const StorefrontContext = React.createContext<StorefrontContextValue | null>(
  null
)

export function useStorefront() {
  const ctx = React.useContext(StorefrontContext)
  if (!ctx) {
    throw new Error("useStorefront must be used inside StorefrontProvider")
  }
  return ctx
}

const ACTIVE_STATUS_SET = new Set<OrderStatus>([
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "CONFIRMED",
  "PREPARING",
  "ALMOST_READY",
  "READY",
])

export function StorefrontProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const userId = session?.user?.id ?? null

  const [cartEntries, setCartEntries] = React.useState<CartEntry[]>([])
  const [hydratedUserId, setHydratedUserId] = React.useState<string | null>(
    null
  )
  const [pickupMode, setPickupMode] = React.useState<PickupMode>("ASAP")
  const [cartOpen, setCartOpenState] = React.useState(false)
  const [pendingSwitch, setPendingSwitch] = React.useState<{
    item: FoodCardItem
    quantity: number
  } | null>(null)
  const [authPromptItem, setAuthPromptItem] =
    React.useState<FoodCardItem | null>(null)
  const [authPromptOpen, setAuthPromptOpen] = React.useState(false)
  const [compareIds, setCompareIds] = React.useState<string[]>([
    SAMPLE_FOODS[0]!.id,
    SAMPLE_FOODS[6]!.id,
  ])
  const [compareDialogOpen, setCompareDialogOpen] = React.useState(false)

  const [orders, setOrders] = React.useState<CustomerOrder[]>([])
  const [ordersHydrated, setOrdersHydrated] = React.useState(false)

  // Scope cart & orders strictly to authenticated users; guests have empty state.
  React.useEffect(() => {
    if (isSessionPending) return

    if (!userId) {
      setCartEntries([])
      setOrders([])
      setCartOpenState(false)
      setHydratedUserId(null)
      setOrdersHydrated(true)
      return
    }

    const cartKey = `${CART_STORAGE_PREFIX}.${userId}`
    const ordersKey = `${ORDERS_STORAGE_PREFIX}.${userId}`

    try {
      const savedCart = window.localStorage.getItem(cartKey)
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as {
          menuItemId: string
          quantity: number
        }[]
        if (Array.isArray(parsed)) {
          const restored: CartEntry[] = []
          for (const row of parsed) {
            const food = SAMPLE_FOODS.find((f) => f.id === row.menuItemId)
            if (food && row.quantity > 0) {
              restored.push({ item: food, quantity: row.quantity })
            }
          }
          setCartEntries(restored)
        }
      } else {
        setCartEntries([])
      }
    } catch {
      setCartEntries([])
    }

    try {
      const savedOrders = window.localStorage.getItem(ordersKey)
      if (savedOrders) {
        const parsed = JSON.parse(savedOrders) as CustomerOrder[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          setOrders(parsed)
        } else {
          setOrders(buildSeededOrders())
        }
      } else {
        setOrders(buildSeededOrders())
      }
    } catch {
      setOrders(buildSeededOrders())
    } finally {
      setHydratedUserId(userId)
      setOrdersHydrated(true)
    }
  }, [userId, isSessionPending])

  React.useEffect(() => {
    if (!userId || hydratedUserId !== userId) return
    try {
      const compact = cartEntries.map((e) => ({
        menuItemId: e.item.id,
        quantity: e.quantity,
      }))
      window.localStorage.setItem(
        `${CART_STORAGE_PREFIX}.${userId}`,
        JSON.stringify(compact)
      )
    } catch {
      // Ignore storage quota issues
    }
  }, [cartEntries, userId, hydratedUserId])

  React.useEffect(() => {
    if (!userId || hydratedUserId !== userId || !ordersHydrated) return
    try {
      window.localStorage.setItem(
        `${ORDERS_STORAGE_PREFIX}.${userId}`,
        JSON.stringify(orders)
      )
    } catch {
      // Ignore storage quota issues
    }
  }, [orders, ordersHydrated, userId, hydratedUserId])

  const openAuthPrompt = React.useCallback((item?: FoodCardItem) => {
    setAuthPromptItem(item ?? null)
    setAuthPromptOpen(true)
  }, [])

  const setCartOpen = React.useCallback(
    (open: boolean) => {
      if (open && !userId) {
        openAuthPrompt()
        return
      }
      setCartOpenState(open)
    },
    [userId, openAuthPrompt]
  )

  const activeCafeId = cartEntries[0]?.item.cafeId
  const activeCafe = SAMPLE_CAFES.find((c) => c.id === activeCafeId)
  const cartCount = cartEntries.reduce((sum, entry) => sum + entry.quantity, 0)
  const comparedItems = SAMPLE_FOODS.filter((item) =>
    compareIds.includes(item.id)
  )

  const addToCart = React.useCallback(
    (item: FoodCardItem, quantity = 1): boolean => {
      if (!userId) {
        openAuthPrompt(item)
        return false
      }
      if (activeCafeId && activeCafeId !== item.cafeId) {
        setPendingSwitch({ item, quantity })
        return false
      }
      setCartEntries((prev) => {
        const existing = prev.find((entry) => entry.item.id === item.id)
        if (existing) {
          return prev.map((entry) =>
            entry.item.id === item.id
              ? { ...entry, quantity: entry.quantity + quantity }
              : entry
          )
        }
        return [...prev, { item, quantity }]
      })
      return true
    },
    [userId, activeCafeId, openAuthPrompt]
  )

  const confirmCafeSwitch = React.useCallback(() => {
    if (!pendingSwitch || !userId) return
    setCartEntries([
      { item: pendingSwitch.item, quantity: pendingSwitch.quantity },
    ])
    setPendingSwitch(null)
    setCartOpenState(true)
  }, [pendingSwitch, userId])

  const updateQty = React.useCallback((foodId: string, delta: number) => {
    setCartEntries((prev) =>
      prev
        .map((entry) =>
          entry.item.id === foodId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    )
  }, [])

  const removeFromCart = React.useCallback((foodId: string) => {
    setCartEntries((prev) => prev.filter((e) => e.item.id !== foodId))
  }, [])

  const clearCart = React.useCallback(() => {
    setCartEntries([])
  }, [])

  const toggleCompare = React.useCallback((item: FoodCardItem) => {
    setCompareIds((prev) => {
      if (prev.includes(item.id)) {
        return prev.filter((id) => id !== item.id)
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), item.id]
      }
      return [...prev, item.id]
    })
  }, [])

  const getCartQuantity = React.useCallback(
    (foodId: string) =>
      cartEntries.find((entry) => entry.item.id === foodId)?.quantity ?? 0,
    [cartEntries]
  )

  const getOrderById = React.useCallback(
    (orderId: string) => orders.find((o) => o.id === orderId),
    [orders]
  )

  const placeOrder = React.useCallback(
    (params: PlaceOrderParams): CustomerOrder => {
      if (!userId) {
        throw new Error("Please sign in to place an order.")
      }
      if (cartEntries.length === 0 || !activeCafeId) {
        throw new Error("Cannot place an order with an empty tray.")
      }
      const newOrder = createOrderFromTray({
        cafeId: activeCafeId,
        entries: cartEntries,
        pickupMode: params.pickupMode,
        scheduledSlotIso: params.scheduledSlotIso,
        scheduledSlotLabel: params.scheduledSlotLabel,
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        customerNotes: params.customerNotes,
      })

      setOrders((prev) => [newOrder, ...prev])
      setCartEntries([])
      return newOrder
    },
    [userId, activeCafeId, cartEntries]
  )

  const submitPaymentProof = React.useCallback((params: SubmitProofParams) => {
    const nowIso = new Date().toISOString()
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== params.orderId) return order
        const bank = getCafeBankAccounts(order.cafeId).find(
          (b) => b.id === params.cafeBankAccountId
        )
        const proof: OrderPaymentProof = {
          cafeBankAccountId: params.cafeBankAccountId,
          providerName: bank?.providerName ?? "Telebirr",
          accountNumberOrPhone: bank?.accountNumberOrPhone ?? "",
          transactionReference: params.transactionReference.trim().toUpperCase(),
          screenshotDataUrl: params.screenshotDataUrl,
          submittedAt: nowIso,
        }
        return {
          ...order,
          status: "PAYMENT_SUBMITTED",
          rejectionReason: undefined,
          paymentProof: proof,
        }
      })
    )
  }, [])

  const verifyOrderPayment = React.useCallback((orderId: string) => {
    const now = new Date()
    const nowIso = now.toISOString()
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        if (
          order.status !== "PAYMENT_SUBMITTED" &&
          order.status !== "AWAITING_PAYMENT"
        ) {
          return order
        }
        const readyDate =
          order.pickupMode === "SCHEDULED" && order.scheduledFor
            ? new Date(order.scheduledFor)
            : new Date(
                now.getTime() +
                  (order.basePrepMinutes + order.queueDelayMinutes) * 60_000
              )

        return {
          ...order,
          status: "CONFIRMED",
          isCommissionBillable: true,
          confirmedAt: nowIso,
          estimatedReadyAt: readyDate.toISOString(),
          paymentProof: order.paymentProof
            ? {
                ...order.paymentProof,
                verifiedAt: nowIso,
                verifiedByLabel: `${order.cafeName} Cashier`,
              }
            : undefined,
        }
      })
    )
  }, [])

  const rejectOrderPayment = React.useCallback(
    (orderId: string, reason: string) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order
          return {
            ...order,
            status: "REJECTED",
            isCommissionBillable: false,
            rejectionReason: reason,
          }
        })
      )
    },
    []
  )

  const advanceOrderStatus = React.useCallback(
    (orderId: string, nextStatus: OrderStatus) => {
      const now = new Date()
      const nowIso = now.toISOString()
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order
          const updated: CustomerOrder = { ...order, status: nextStatus }
          if (nextStatus === "CONFIRMED") {
            updated.isCommissionBillable = true
            updated.confirmedAt = updated.confirmedAt ?? nowIso
            if (updated.paymentProof && !updated.paymentProof.verifiedAt) {
              updated.paymentProof = {
                ...updated.paymentProof,
                verifiedAt: nowIso,
                verifiedByLabel: `${order.cafeName} Cashier`,
              }
            }
          }
          if (nextStatus === "PREPARING") {
            updated.confirmedAt = updated.confirmedAt ?? nowIso
            updated.preparingAt = nowIso
            if (order.pickupMode === "ASAP") {
              updated.estimatedReadyAt = new Date(
                now.getTime() + Math.max(4, order.basePrepMinutes) * 60_000
              ).toISOString()
            }
          }
          if (nextStatus === "ALMOST_READY") {
            updated.preparingAt = updated.preparingAt ?? nowIso
            updated.almostReadyAt = nowIso
            updated.estimatedReadyAt = new Date(
              now.getTime() + 5 * 60_000
            ).toISOString()
          }
          if (nextStatus === "READY") {
            updated.almostReadyAt = updated.almostReadyAt ?? nowIso
            updated.readyAt = nowIso
            updated.estimatedReadyAt = nowIso
          }
          if (nextStatus === "COMPLETED") {
            updated.readyAt = updated.readyAt ?? nowIso
            updated.completedAt = nowIso
          }
          return updated
        })
      )
    },
    []
  )

  const cancelOrder = React.useCallback((orderId: string, reason?: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        if (
          order.status !== "AWAITING_PAYMENT" &&
          order.status !== "PAYMENT_SUBMITTED"
        ) {
          return order
        }
        return {
          ...order,
          status: "CANCELLED",
          isCommissionBillable: false,
          cancelReason: reason ?? "Cancelled by customer",
        }
      })
    )
  }, [])

  const submitOrderReview = React.useCallback((params: SubmitReviewParams) => {
    const nowIso = new Date().toISOString()
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== params.orderId) return order
        const existingIndex = order.reviews.findIndex(
          (r) => r.menuItemId === params.menuItemId
        )
        const review = {
          menuItemId: params.menuItemId,
          rating: params.rating,
          comment: params.comment.trim(),
          submittedAt: nowIso,
        }
        const nextReviews =
          existingIndex >= 0
            ? order.reviews.map((r, i) => (i === existingIndex ? review : r))
            : [...order.reviews, review]
        return { ...order, reviews: nextReviews }
      })
    )
  }, [])

  const reorderToTray = React.useCallback(
    (order: CustomerOrder) => {
      if (!userId) {
        openAuthPrompt()
        return
      }
      const restored: CartEntry[] = []
      for (const line of order.items) {
        const food = SAMPLE_FOODS.find((f) => f.id === line.menuItemId)
        if (food) {
          restored.push({ item: food, quantity: line.quantity })
        }
      }
      if (restored.length > 0) {
        setCartEntries(restored)
        setPickupMode(order.pickupMode)
      }
    },
    [userId, openAuthPrompt]
  )

  const activeOrders = React.useMemo(
    () => orders.filter((o) => ACTIVE_STATUS_SET.has(o.status)),
    [orders]
  )
  const activeOrderCount = activeOrders.length
  const latestActiveOrder = activeOrders[0]
  const callbackParam = encodeURIComponent(pathname || "/")

  const value = React.useMemo<StorefrontContextValue>(
    () => ({
      cartEntries,
      cartCount,
      cartOpen,
      setCartOpen,
      pickupMode,
      setPickupMode,
      activeCafe,
      compareIds,
      openCompareDialog: () => setCompareDialogOpen(true),
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      toggleCompare,
      getCartQuantity,
      orders,
      ordersHydrated,
      activeOrderCount,
      latestActiveOrder,
      getOrderById,
      placeOrder,
      submitPaymentProof,
      verifyOrderPayment,
      rejectOrderPayment,
      advanceOrderStatus,
      cancelOrder,
      submitOrderReview,
      reorderToTray,
    }),
    [
      cartEntries,
      cartCount,
      cartOpen,
      setCartOpen,
      pickupMode,
      activeCafe,
      compareIds,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      toggleCompare,
      getCartQuantity,
      orders,
      ordersHydrated,
      activeOrderCount,
      latestActiveOrder,
      getOrderById,
      placeOrder,
      submitPaymentProof,
      verifyOrderPayment,
      rejectOrderPayment,
      advanceOrderStatus,
      cancelOrder,
      submitOrderReview,
      reorderToTray,
    ]
  )

  return (
    <StorefrontContext.Provider value={value}>
      {children}

      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        entries={cartEntries}
        cafeName={activeCafe?.name}
        commissionMode={activeCafe?.commissionMode}
        pickupMode={pickupMode}
        onPickupModeChange={setPickupMode}
        onUpdateQty={updateQty}
        onRemove={removeFromCart}
        onClear={clearCart}
      />

      <CompareTray
        items={comparedItems}
        onRemove={(id) =>
          setCompareIds((prev) => prev.filter((entryId) => entryId !== id))
        }
        onClear={() => setCompareIds([])}
        onCompare={() => setCompareDialogOpen(true)}
      />

      {/* Auth Gate Dialog when an unsigned guest tries to add to tray, buy, or open cart */}
      <Dialog
        open={authPromptOpen}
        onOpenChange={(open) => {
          setAuthPromptOpen(open)
          if (!open) setAuthPromptItem(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground">
              <HugeiconsIcon
                icon={authPromptItem ? ShoppingBag01Icon : LockPasswordIcon}
                className="size-5"
              />
            </div>
            <DialogTitle className="text-2xl">
              Sign in or register to order
            </DialogTitle>
            <DialogDescription>
              {authPromptItem
                ? `Create a student/teacher account or sign in to add ${authPromptItem.title} to your tray and check out.`
                : "Sign in or create an account to build your single-cafe tray, pay directly, and get your pickup QR code."}
            </DialogDescription>
          </DialogHeader>

          {authPromptItem && (
            <div className="tile flex items-center gap-3 p-3">
              <FoodImage
                src={authPromptItem.imageUrl}
                alt={authPromptItem.title}
                seed={authPromptItem.id}
                categorySlug={authPromptItem.categorySlug}
                showIcon={false}
                className="size-14 shrink-0 rounded-2xl"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-muted-foreground">
                  {authPromptItem.cafeName}
                </p>
                <p className="line-clamp-1 font-heading text-sm font-semibold">
                  {authPromptItem.title}
                </p>
                <PriceTag
                  santim={authPromptItem.priceSantim}
                  size="sm"
                  className="mt-0.5"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              variant="brand"
              size="lg"
              className="w-full"
              onClick={() => {
                setAuthPromptOpen(false)
                router.push(`/login?callbackUrl=${callbackParam}`)
              }}
            >
              Sign in to continue
              <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => {
                setAuthPromptOpen(false)
                router.push(`/create-account?callbackUrl=${callbackParam}`)
              }}
            >
              <HugeiconsIcon icon={UserAdd01Icon} className="size-4" />
              Create an account (Register)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(pendingSwitch)}
        onOpenChange={(open) => !open && setPendingSwitch(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start a tray at a new cafe?</AlertDialogTitle>
            <AlertDialogDescription>
              Your tray currently holds items from{" "}
              <strong className="text-foreground">{activeCafe?.name}</strong>.
              Because payments go directly to each cafe&apos;s bank account, one
              order covers one cafe at a time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep current tray</AlertDialogCancel>
            <AlertDialogAction variant="brand" onClick={confirmCafeSwitch}>
              Switch to {pendingSwitch?.item.cafeName}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={compareDialogOpen} onOpenChange={setCompareDialogOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              Side-by-side cafe comparison
            </DialogTitle>
            <DialogDescription>
              Compare price, live queue wait time, and verified student rating
              before ordering.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            {comparedItems.map((item) => (
              <div key={item.id} className="tile space-y-3 p-4">
                <div className="flex items-center gap-3">
                  <FoodImage
                    src={item.imageUrl}
                    alt={item.title}
                    seed={item.id}
                    categorySlug={item.categorySlug}
                    showIcon={false}
                    className="size-16 shrink-0 rounded-2xl"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {item.cafeName}
                    </p>
                    <p className="line-clamp-1 font-heading text-base font-semibold">
                      {item.title}
                    </p>
                    <RatingStars
                      value={item.rating}
                      count={item.ratingCount}
                      className="mt-1"
                    />
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-2xl bg-card p-3">
                    <dt className="text-muted-foreground">Price</dt>
                    <dd className="mt-1">
                      <PriceTag santim={item.priceSantim} size="sm" />
                    </dd>
                  </div>
                  <div className="rounded-2xl bg-card p-3">
                    <dt className="text-muted-foreground">Total wait</dt>
                    <dd className="numeral mt-1 text-[15px]">
                      ~{item.prepMinutes + item.queueWaitMinutes} min
                    </dd>
                  </div>
                </dl>
                <Button
                  variant="ink"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setCompareDialogOpen(false)
                    const added = addToCart(item)
                    if (added) {
                      setCartOpen(true)
                    }
                  }}
                >
                  Order from {item.cafeName}
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </StorefrontContext.Provider>
  )
}
