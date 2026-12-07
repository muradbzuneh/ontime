"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  Clock01Icon,
  Delete02Icon,
  MinusSignIcon,
  ShoppingBag01Icon,
  Store01Icon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { FoodImage } from "@workspace/ui/components/food-artwork"
import { formatEtbAmount, PriceTag } from "@workspace/ui/components/price-tag"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import {
  type CommissionMode,
  type FoodCardItem,
  getCustomerCommissionSantim,
} from "@/lib/ui-sample-data"

export interface CartEntry {
  item: FoodCardItem
  quantity: number
}

export interface CartDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entries: CartEntry[]
  cafeName?: string
  commissionMode?: CommissionMode
  pickupMode: "ASAP" | "SCHEDULED"
  onPickupModeChange: (mode: "ASAP" | "SCHEDULED") => void
  onUpdateQty: (foodId: string, delta: number) => void
  onRemove: (foodId: string) => void
  onClear: () => void
}

export function CartDrawer({
  open,
  onOpenChange,
  entries,
  cafeName,
  commissionMode = "CUSTOMER_PAYS",
  pickupMode,
  onPickupModeChange,
  onUpdateQty,
  onRemove,
  onClear,
}: CartDrawerProps) {
  const router = useRouter()

  const subtotalSantim = entries.reduce(
    (sum, entry) => sum + entry.item.priceSantim * entry.quantity,
    0
  )
  const customerFeeSantim =
    entries.length > 0 ? getCustomerCommissionSantim(commissionMode) : 0
  const totalSantim = subtotalSantim + customerFeeSantim

  const maxEtaMinutes = entries.reduce(
    (max, entry) =>
      Math.max(max, entry.item.prepMinutes + entry.item.queueWaitMinutes),
    0
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b border-border pb-5">
          <div className="flex items-center gap-2.5 pr-8">
            <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-soft-foreground">
              <HugeiconsIcon icon={ShoppingBag01Icon} className="size-5" />
            </span>
            <div>
              <SheetTitle className="text-xl">Your tray</SheetTitle>
              <SheetDescription>
                {cafeName ? (
                  <span className="inline-flex items-center gap-1">
                    <HugeiconsIcon icon={Store01Icon} className="size-3.5" />
                    Single-cafe order from {cafeName}
                  </span>
                ) : (
                  "One cafe per order for instant bank transfer"
                )}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {entries.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-wash text-muted-foreground">
              <HugeiconsIcon icon={ShoppingBag01Icon} className="size-7" />
            </span>
            <p className="mt-4 font-heading text-lg font-semibold">
              Your tray is empty
            </p>
            <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
              Tap + Add on any dish to build a single-cafe pre-order and skip the
              lunch rush.
            </p>
            <Button
              variant="ink"
              className="mt-6"
              onClick={() => onOpenChange(false)}
            >
              Browse menu
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {/* Pickup Timing Toggle */}
              <div className="tile p-3">
                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Pickup timing</span>
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    <HugeiconsIcon icon={Clock01Icon} className="size-3.5 text-primary" />
                    Est. ~{maxEtaMinutes} min
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 rounded-full bg-card p-1 shadow-[var(--shadow-pop)]">
                  {(["ASAP", "SCHEDULED"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onPickupModeChange(mode)}
                      className={
                        pickupMode === mode
                          ? "rounded-full bg-ink-surface px-3 py-1.5 text-xs font-semibold text-ink-foreground transition"
                          : "rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                      }
                    >
                      {mode === "ASAP" ? "ASAP Pickup" : "Schedule Later"}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="space-y-3">
                {entries.map(({ item, quantity }) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3.5 rounded-[var(--radius-inner)] bg-wash p-3"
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
                      <p className="line-clamp-1 font-heading text-sm font-semibold">
                        {item.title}
                      </p>
                      <PriceTag
                        santim={item.priceSantim * quantity}
                        size="sm"
                        className="mt-0.5"
                      />
                    </div>
                    <div className="flex items-center gap-1 rounded-full bg-card p-1 shadow-[var(--shadow-pop)]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`Decrease ${item.title}`}
                        className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-wash hover:text-foreground"
                      >
                        <HugeiconsIcon icon={MinusSignIcon} className="size-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`Increase ${item.title}`}
                        className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-wash hover:text-foreground"
                      >
                        <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive-soft hover:text-destructive"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClear}
                  className="text-xs font-medium text-muted-foreground transition hover:text-destructive"
                >
                  Clear tray
                </button>
              </div>
            </div>

            <SheetFooter className="border-t border-border bg-card">
              <div className="surface-dark space-y-3 p-5">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-white/65">
                    <dt>Food subtotal</dt>
                    <dd className="font-mono tabular-nums">
                      {formatEtbAmount(subtotalSantim, true)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-white/65">
                    <dt className="flex items-center gap-1.5">
                      ontime.et fee
                      {customerFeeSantim === 0 && (
                        <Badge variant="success" size="sm">
                          Covered by cafe
                        </Badge>
                      )}
                    </dt>
                    <dd className="font-mono tabular-nums">
                      {formatEtbAmount(customerFeeSantim, true)}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-end justify-between border-t border-white/10 pt-3">
                  <span className="text-sm text-white/70">Total to pay</span>
                  <PriceTag
                    santim={totalSantim}
                    size="lg"
                    tone="light"
                    showDecimals
                    className="[&>span]:text-3xl"
                  />
                </div>

                <Button
                  variant="brand"
                  size="lg"
                  className="mt-2 w-full"
                  onClick={() => {
                    onOpenChange(false)
                    router.push("/checkout")
                  }}
                >
                  Continue to Checkout
                </Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
