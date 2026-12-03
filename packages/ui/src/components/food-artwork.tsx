"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Coffee01Icon,
  Dish01Icon,
  FireIcon,
  Restaurant01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"

type FoodPalette = {
  tint: string
  blobA: string
  blobB: string
  ink: string
  icon: typeof Dish01Icon
}

const FOOD_PALETTES: Record<string, FoodPalette> = {
  breakfast: {
    tint: "oklch(0.96 0.032 72)",
    blobA: "oklch(0.88 0.12 72)",
    blobB: "oklch(0.84 0.13 50)",
    ink: "oklch(0.473 0.137 46.201)",
    icon: FireIcon,
  },
  traditional: {
    tint: "oklch(0.955 0.036 52)",
    blobA: "oklch(0.82 0.14 52)",
    blobB: "oklch(0.89 0.12 85)",
    ink: "oklch(0.473 0.137 46.201)",
    icon: Dish01Icon,
  },
  "fast-food": {
    tint: "oklch(0.96 0.035 42)",
    blobA: "oklch(0.84 0.145 45)",
    blobB: "oklch(0.88 0.13 78)",
    ink: "oklch(0.51 0.16 40)",
    icon: Restaurant01Icon,
  },
  "hot-drinks": {
    tint: "oklch(0.95 0.025 58)",
    blobA: "oklch(0.82 0.095 58)",
    blobB: "oklch(0.88 0.11 78)",
    ink: "oklch(0.42 0.11 45)",
    icon: Coffee01Icon,
  },
  pastries: {
    tint: "oklch(0.965 0.028 82)",
    blobA: "oklch(0.89 0.115 84)",
    blobB: "oklch(0.86 0.11 60)",
    ink: "oklch(0.5 0.13 55)",
    icon: SparklesIcon,
  },
  default: {
    tint: "oklch(0.955 0.032 62)",
    blobA: "oklch(0.86 0.135 60)",
    blobB: "oklch(0.89 0.125 82)",
    ink: "oklch(0.555 0.163 48.998)",
    icon: Dish01Icon,
  },
}

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 16777619)
  }
  return h >>> 0
}

export interface FoodArtworkProps {
  seed?: string
  categorySlug?: string
  title?: string
  size?: "md" | "lg"
  showIcon?: boolean
  className?: string
}

/**
 * Deterministic warm food-card cover art when a dish photo is not yet uploaded.
 */
export function FoodArtwork({
  seed = "ontime",
  categorySlug = "default",
  title,
  size = "md",
  showIcon = true,
  className,
}: FoodArtworkProps) {
  const palette = FOOD_PALETTES[categorySlug] ?? FOOD_PALETTES.default!
  const h = hashSeed(seed)
  const ax = 15 + (h % 40)
  const ay = 10 + ((h >> 6) % 35)
  const bx = 55 + ((h >> 12) % 35)
  const by = 50 + ((h >> 18) % 40)
  const tileSize =
    size === "lg" ? "size-24 rounded-[28px]" : "size-[30%] max-w-22 rounded-[22%]"

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={!title}
      style={{
        backgroundColor: palette.tint,
        backgroundImage: `radial-gradient(48% 58% at ${ax}% ${ay}%, ${palette.blobA} 0%, transparent 72%), radial-gradient(52% 62% at ${bx}% ${by}%, ${palette.blobB} 0%, transparent 72%)`,
      }}
    >
      <div
        className="hatch pointer-events-none absolute -right-6 -bottom-6 size-1/2 rotate-6 rounded-[40%] opacity-[0.09]"
        style={{ color: palette.ink }}
      />
      {showIcon && (
        <div className="absolute inset-0 grid place-items-center">
          <div
            className={cn(
              "grid aspect-square place-items-center border border-white/75 bg-white/60 shadow-[0_20px_40px_-18px_rgb(24_20_18/0.3)] backdrop-blur-xl",
              tileSize
            )}
            style={{ color: palette.ink }}
          >
            <HugeiconsIcon
              icon={palette.icon}
              className="size-[44%]"
              strokeWidth={1.65}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export interface FoodImageProps {
  src?: string | null
  alt: string
  seed?: string
  categorySlug?: string
  size?: "md" | "lg"
  showIcon?: boolean
  className?: string
  imgClassName?: string
}

/** Renders the dish photo if valid, otherwise falls back cleanly to FoodArtwork. */
export function FoodImage({
  src,
  alt,
  seed,
  categorySlug,
  size = "md",
  showIcon = true,
  className,
  imgClassName,
}: FoodImageProps) {
  const [failed, setFailed] = React.useState(false)

  if (src && !failed) {
    return (
      <div className={cn("relative overflow-hidden bg-wash", className)}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn("size-full object-cover", imgClassName)}
        />
      </div>
    )
  }

  return (
    <FoodArtwork
      seed={seed ?? alt}
      categorySlug={categorySlug}
      title={alt}
      size={size}
      showIcon={showIcon}
      className={className}
    />
  )
}
