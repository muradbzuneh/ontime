import * as React from "react"
import { cn } from "cn"

export interface PriceTagProps {
  /** Amount in integer santim (1 ETB = 100 santim) */
  santim: number
  /** Optional original price in santim for showing discount/strike-through */
  originalSantim?: number
  size?: "sm" | "md" | "lg"
  tone?: "ink" | "light"
  showDecimals?: boolean
  className?: string
}

/**
 * Formats integer santim into Ethiopian Birr (ETB) with tabular lining numerals.
 */
export function formatEtbAmount(santim: number, showDecimals = false): string {
  const birr = santim / 100
  if (!showDecimals && santim % 100 === 0) {
    return `${birr.toLocaleString("en-US", { maximumFractionDigits: 0 })} ETB`
  }
  return `${birr.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ETB`
}

export function PriceTag({
  santim,
  originalSantim,
  size = "md",
  tone = "ink",
  showDecimals = false,
  className,
}: PriceTagProps) {
  const sizes = {
    sm: "text-[15px]",
    md: "text-lg",
    lg: "text-[36px] sm:text-[42px] leading-none",
  }

  const mainTone = tone === "light" ? "text-white" : "text-foreground"
  const strikeTone = tone === "light" ? "text-white/45" : "text-muted-foreground"
  const isFree = santim <= 0

  if (isFree) {
    return (
      <span
        className={cn(
          "numeral",
          sizes[size],
          tone === "light" ? "text-success" : "text-success",
          className
        )}
      >
        Free
      </span>
    )
  }

  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span className={cn("numeral", sizes[size], mainTone)}>
        {formatEtbAmount(santim, showDecimals)}
      </span>
      {originalSantim !== undefined && originalSantim > santim && (
        <span
          className={cn(
            "font-heading font-medium line-through tabular-nums",
            strikeTone,
            size === "lg" ? "text-lg" : "text-xs"
          )}
        >
          {formatEtbAmount(originalSantim, showDecimals)}
        </span>
      )}
    </span>
  )
}
