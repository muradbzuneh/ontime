"use client"

import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  Cancel01Icon,
  GitCompareIcon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import type { FoodCardItem } from "@/lib/ui-sample-data"

export interface CompareTrayProps {
  items: FoodCardItem[]
  onRemove: (id: string) => void
  onClear: () => void
  onCompare: () => void
}

export function CompareTray({
  items,
  onRemove,
  onClear,
  onCompare,
}: CompareTrayProps) {
  const pathname = usePathname()

  if (items.length === 0) return null

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-5 z-40 px-4",
        pathname.startsWith("/items/") && "max-lg:bottom-24"
      )}
    >
      <div className="surface-dark pointer-events-auto mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-4 py-3 shadow-[var(--shadow-lift)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-chart-2">
            <HugeiconsIcon icon={GitCompareIcon} className="size-4" />
            Compare ({items.length}/4)
          </span>
          {items.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 py-1 pr-1.5 pl-3 text-xs text-white"
            >
              <span className="max-w-[120px] truncate">{item.title}</span>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`Remove ${item.title} from compare`}
                className="grid size-4 place-items-center rounded-full text-white/60 hover:bg-white/20 hover:text-white"
              >
                <HugeiconsIcon icon={Cancel01Icon} className="size-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-white/60 hover:text-white"
          >
            Clear
          </button>
          <Button
            variant="brand"
            size="sm"
            disabled={items.length < 2}
            onClick={onCompare}
          >
            Compare {items.length}
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
