import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

export interface SectionHeaderProps {
  eyebrow?: string
  title: string
  action?: React.ReactNode
  actionLabel?: string
  onActionClick?: () => void
  className?: string
}

/**
 * Editorial section header inspired by widget headers with an eyebrow,
 * display title, and an optional circular action trigger.
 */
export function SectionHeader({
  eyebrow,
  title,
  action,
  actionLabel = "See all",
  onActionClick,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "mb-6 flex items-end justify-between gap-4",
        className
      )}
    >
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="text-[26px] leading-tight sm:text-[34px]">{title}</h2>
      </div>
      {action ? (
        action
      ) : onActionClick ? (
        <button
          type="button"
          onClick={onActionClick}
          className="group flex shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <span className="hidden sm:inline">{actionLabel}</span>
          <span className="icon-btn size-10 group-hover:bg-ink-surface group-hover:text-ink-foreground">
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
          </span>
        </button>
      ) : null}
    </div>
  )
}
