"use client"

import * as React from "react"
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
import { Badge } from "@workspace/ui/components/badge"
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
import { RatingChip, RatingStars } from "@workspace/ui/components/rating"
import { CartDrawer, type CartEntry } from "@/components/cart-drawer"
import { CompareTray } from "@/components/compare-tray"
import {
  type CafeCardItem,
  type FoodCardItem,
  SAMPLE_CAFES,
  SAMPLE_FOODS,
} from "@/lib/ui-sample-data"

interface StorefrontContextValue {
  cartEntries: CartEntry[]
  cartCount: number
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  activeCafe?: CafeCardItem
  compareIds: string[]
  setActiveFood: (item: FoodCardItem | null) => void
  openCompareDialog: () => void
  addToCart: (item: FoodCardItem) => void
  updateQty: (foodId: string, delta: number) => void
  removeFromCart: (foodId: string) => void
  clearCart: () => void
  toggleCompare: (item: FoodCardItem) => void
  getCartQuantity: (foodId: string) => number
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

export function StorefrontProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [cartEntries, setCartEntries] = React.useState<CartEntry[]>([
    { item: SAMPLE_FOODS[0]!, quantity: 1 },
  ])
  const [cartOpen, setCartOpen] = React.useState(false)
  const [pendingSwitchItem, setPendingSwitchItem] =
    React.useState<FoodCardItem | null>(null)
  const [compareIds, setCompareIds] = React.useState<string[]>([
    SAMPLE_FOODS[0]!.id,
    SAMPLE_FOODS[6]!.id,
  ])
  const [compareDialogOpen, setCompareDialogOpen] = React.useState(false)
  const [activeFood, setActiveFood] = React.useState<FoodCardItem | null>(null)

  const activeCafeId = cartEntries[0]?.item.cafeId
  const activeCafe = SAMPLE_CAFES.find((c) => c.id === activeCafeId)
  const cartCount = cartEntries.reduce((sum, entry) => sum + entry.quantity, 0)
  const comparedItems = SAMPLE_FOODS.filter((item) =>
    compareIds.includes(item.id)
  )

  const addToCart = React.useCallback(
    (item: FoodCardItem) => {
      if (activeCafeId && activeCafeId !== item.cafeId) {
        setPendingSwitchItem(item)
        return
      }
      setCartEntries((prev) => {
        const existing = prev.find((entry) => entry.item.id === item.id)
        if (existing) {
          return prev.map((entry) =>
            entry.item.id === item.id
              ? { ...entry, quantity: entry.quantity + 1 }
              : entry
          )
        }
        return [...prev, { item, quantity: 1 }]
      })
    },
    [activeCafeId]
  )

  const confirmCafeSwitch = React.useCallback(() => {
    if (!pendingSwitchItem) return
    setCartEntries([{ item: pendingSwitchItem, quantity: 1 }])
    setPendingSwitchItem(null)
    setCartOpen(true)
  }, [pendingSwitchItem])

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

  const value = React.useMemo<StorefrontContextValue>(
    () => ({
      cartEntries,
      cartCount,
      cartOpen,
      setCartOpen,
      activeCafe,
      compareIds,
      setActiveFood,
      openCompareDialog: () => setCompareDialogOpen(true),
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      toggleCompare,
      getCartQuantity,
    }),
    [
      cartEntries,
      cartCount,
      cartOpen,
      activeCafe,
      compareIds,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      toggleCompare,
      getCartQuantity,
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

      <AlertDialog
        open={Boolean(pendingSwitchItem)}
        onOpenChange={(open) => !open && setPendingSwitchItem(null)}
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
              Switch to {pendingSwitchItem?.cafeName}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(activeFood)}
        onOpenChange={(open) => !open && setActiveFood(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {activeFood && (
            <>
              <FoodImage
                src={activeFood.imageUrl}
                alt={activeFood.title}
                seed={activeFood.id}
                categorySlug={activeFood.categorySlug}
                size="lg"
                className="aspect-[16/10] w-full rounded-[var(--radius-inner)]"
              />
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand">{activeFood.categoryName}</Badge>
                  <RatingChip
                    value={activeFood.rating}
                    count={activeFood.ratingCount}
                  />
                </div>
                <DialogTitle className="pt-1 text-2xl">
                  {activeFood.title}
                </DialogTitle>
                <DialogDescription>{activeFood.description}</DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="tile p-3.5">
                  <p className="text-xs text-muted-foreground">Price</p>
                  <PriceTag
                    santim={activeFood.priceSantim}
                    size="sm"
                    className="mt-1"
                  />
                </div>
                <div className="tile p-3.5">
                  <p className="text-xs text-muted-foreground">Est. ready</p>
                  <p className="numeral mt-1 text-base">
                    ~{activeFood.prepMinutes + activeFood.queueWaitMinutes} min
                  </p>
                </div>
                <div className="tile p-3.5">
                  <p className="text-xs text-muted-foreground">Cafe</p>
                  <p className="mt-1 truncate text-xs font-semibold">
                    {activeFood.cafeName}
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5">
                <Button
                  variant="brand"
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    addToCart(activeFood)
                    setActiveFood(null)
                    setCartOpen(true)
                  }}
                >
                  Add to tray
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => toggleCompare(activeFood)}
                >
                  {compareIds.includes(activeFood.id) ? "Compared" : "Compare"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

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
                    addToCart(item)
                    setCompareDialogOpen(false)
                    setCartOpen(true)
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
