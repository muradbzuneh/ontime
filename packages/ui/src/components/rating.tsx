import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { StarIcon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

export interface RatingChipProps {
  value?: number | null
  count?: number
  className?: string
  tone?: "wash" | "dark"
}

/** Compact pill showing star score (e.g. ★ 4.8) or "New" for unrated dishes. */
export function RatingChip({
  value,
  count,
  className,
  tone = "wash",
}: RatingChipProps) {
  const hasScore = typeof value === "number" && value > 0

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
        tone === "dark"
          ? "bg-white/10 text-white"
          : "bg-wash text-foreground",
        className
      )}
    >
      <HugeiconsIcon
        icon={StarIcon}
        className="size-3.5 fill-chart-2 text-chart-2"
        strokeWidth={1.8}
      />
      <span>{hasScore ? value.toFixed(1) : "New"}</span>
      {count !== undefined && count > 0 && (
        <span
          className={cn(
            "font-normal",
            tone === "dark" ? "text-white/55" : "text-muted-foreground"
          )}
        >
          ({count})
        </span>
      )}
    </span>
  )
}

export interface RatingStarsProps {
  value?: number
  count?: number
  size?: "sm" | "lg"
  showValue?: boolean
  className?: string
}

/** Five-star visual bar with partial star fill and optional review count. */
export function RatingStars({
  value = 0,
  count,
  size = "sm",
  showValue = true,
  className,
}: RatingStarsProps) {
  const iconSize = size === "lg" ? "size-[18px]" : "size-3.5"
  const clamped = Math.max(0, Math.min(5, value))

  return (
    <span
      className={cn("inline-flex items-center gap-1.5", className)}
      title={`${clamped.toFixed(1)} out of 5`}
    >
      <span className="relative inline-flex" aria-hidden="true">
        <span className="flex gap-0.5 text-border">
          {[0, 1, 2, 3, 4].map((index) => (
            <HugeiconsIcon
              key={index}
              icon={StarIcon}
              className={cn(iconSize, "fill-current")}
              strokeWidth={1.5}
            />
          ))}
        </span>
        <span
          className="absolute inset-0 flex gap-0.5 overflow-hidden text-chart-2"
          style={{ width: `${(clamped / 5) * 100}%` }}
        >
          {[0, 1, 2, 3, 4].map((index) => (
            <HugeiconsIcon
              key={index}
              icon={StarIcon}
              className={cn(iconSize, "shrink-0 fill-current")}
              strokeWidth={1.5}
            />
          ))}
        </span>
      </span>
      {showValue && (
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          <span className="text-foreground">
            {clamped > 0 ? clamped.toFixed(1) : "—"}
          </span>
          {count !== undefined && <span className="ml-1">({count})</span>}
        </span>
      )}
    </span>
  )
}
