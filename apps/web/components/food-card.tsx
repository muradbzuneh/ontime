"use client"

import * as React from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  Clock01Icon,
  GitCompareIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { Card } from "@workspace/ui/components/card"
import { FoodImage } from "@workspace/ui/components/food-artwork"
import { PriceTag } from "@workspace/ui/components/price-tag"
import { RatingChip } from "@workspace/ui/components/rating"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import type { FoodCardItem } from "@/lib/ui-sample-data"

export interface FoodCardProps {
  item: FoodCardItem
  href?: string
  inCartQuantity?: number
  isCompared?: boolean
  onAddToCart?: (item: FoodCardItem) => void
  onToggleCompare?: (item: FoodCardItem) => void
  highlightNote?: string
  managementAction?: { label: string; onClick: () => void }
}

/**
 * Facet-inspired food item card: generous squircle radius, inset artwork/photo,
 * floating ETA & compare pills, crisp cafe/category hierarchy, bold ETB price,
 * rating chip, and one-tap Add button.
 */
export function FoodCard({
  item,
  href,
  inCartQuantity = 0,
  isCompared = false,
  onAddToCart,
  onToggleCompare,
  highlightNote,
  managementAction,
}: FoodCardProps) {
  const totalEta = item.prepMinutes + item.queueWaitMinutes
  const discountPercent =
    item.originalPriceSantim && item.originalPriceSantim > item.priceSantim
      ? Math.round(
          ((item.originalPriceSantim - item.priceSantim) /
            item.originalPriceSantim) *
            100
        )
      : 0

  return (
    <Card variant="interactive" className="relative flex flex-col gap-0 p-2.5">
      <div className="relative overflow-hidden rounded-[var(--radius-inner)]">
        <FoodImage
          src={item.imageUrl}
          alt={item.title}
          seed={item.id}
          categorySlug={item.categorySlug}
          className="aspect-[4/3] w-full transition duration-500 group-hover/card:scale-[1.03]"
        />

        {/* Top-left floating ETA / discount cluster */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-obsidian/85 px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums backdrop-blur-md">
            <HugeiconsIcon icon={Clock01Icon} className="size-3 text-chart-2" />
            ~{totalEta} min
          </span>
          {discountPercent > 0 && (
            <span className="inline-flex items-center rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-sm">
              −{discountPercent}%
            </span>
          )}
        </div>

        {/* Top-right floating Compare action */}
        {!managementAction && (
          <div className="absolute top-3 right-3 z-10">
            <button
              type="button"
              aria-pressed={isCompared}
              aria-label={
                isCompared
                  ? `Remove ${item.title} from comparison`
                  : `Compare ${item.title}`
              }
              onClick={(e) => {
                e.stopPropagation()
                onToggleCompare?.(item)
              }}
              className={cn(
                "grid size-9 place-items-center rounded-full shadow-[var(--shadow-pop)] backdrop-blur-md transition hover:scale-105",
                isCompared
                  ? "bg-primary text-primary-foreground"
                  : "bg-card/90 text-muted-foreground hover:text-foreground"
              )}
            >
              <HugeiconsIcon
                icon={isCompared ? Tick02Icon : GitCompareIcon}
                className="size-4"
                strokeWidth={2}
              />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-2.5 pt-4 pb-2">
        <p className="truncate text-[13px] text-muted-foreground">
          {item.categoryName} · {item.cafeName}
        </p>

        <h3 className="mt-1 line-clamp-2 font-heading text-[17px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
          {href ? (
            <Link
              href={href}
              className="text-left after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none"
            >
              {item.title}
            </Link>
          ) : (
            item.title
          )}
        </h3>

        <p className="mt-1 line-clamp-1 text-[13px] text-muted-foreground">
          {item.prepMinutes}m prep + {item.queueWaitMinutes}m queue
        </p>

        {highlightNote && (
          <p className="mt-3 rounded-2xl bg-brand-soft px-3 py-2 text-[13px] leading-snug text-brand-soft-foreground">
            {highlightNote}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <PriceTag
            santim={item.priceSantim}
            originalSantim={item.originalPriceSantim}
            size="md"
          />

          <div className="relative z-10 flex items-center gap-1.5">
            <RatingChip value={item.rating} />
            {managementAction ? (
              <button
                type="button"
                onClick={managementAction.onClick}
                className="inline-flex h-8 items-center rounded-full bg-ink-surface px-3 text-xs font-semibold text-ink-foreground transition hover:opacity-90"
              >
                {managementAction.label}
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onAddToCart?.(item)
                }}
                aria-label={`Add ${item.title} to cart`}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold transition",
                  inCartQuantity > 0
                    ? "bg-primary text-primary-foreground shadow-[var(--shadow-glow)] hover:brightness-110"
                    : "bg-ink-surface text-ink-foreground hover:opacity-90"
                )}
              >
                <HugeiconsIcon
                  icon={Add01Icon}
                  className="size-3.5"
                  strokeWidth={2.4}
                />
                <span>{inCartQuantity > 0 ? inCartQuantity : "Add"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}

export function FoodCardSkeleton() {
  return (
    <Card className="gap-0 p-2.5">
      <Skeleton className="aspect-[4/3] w-full" />
      <div className="space-y-2.5 p-3 pt-4">
        <Skeleton className="h-3 w-1/2 rounded-full" />
        <Skeleton className="h-5 w-4/5 rounded-full" />
        <Skeleton className="h-3 w-2/3 rounded-full" />
        <div className="flex items-center justify-between pt-3">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>
    </Card>
  )
}
