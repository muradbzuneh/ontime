import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowUpRight01Icon,
  Clock01Icon,
  Location01Icon,
  Store01Icon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@workspace/ui/components/badge"
import { Card } from "@workspace/ui/components/card"
import { Progress } from "@workspace/ui/components/progress"
import { RatingChip } from "@workspace/ui/components/rating"
import type { CafeCardItem } from "@/lib/ui-sample-data"

export interface CafeCardProps {
  cafe: CafeCardItem
  onSelect?: (cafe: CafeCardItem) => void
}

export function CafeCard({ cafe, onSelect }: CafeCardProps) {
  const loadPercent = Math.min(
    100,
    Math.round((cafe.activeOrders / cafe.maxConcurrentOrders) * 100)
  )

  return (
    <Card
      variant="interactive"
      className="relative flex flex-col gap-5 p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground">
            <HugeiconsIcon icon={Store01Icon} className="size-6" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-heading text-lg font-semibold tracking-[-0.02em]">
              <button
                type="button"
                onClick={() => onSelect?.(cafe)}
                className="text-left after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none"
              >
                {cafe.name}
              </button>
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <HugeiconsIcon icon={Location01Icon} className="size-3.5 shrink-0" />
              <span className="truncate">{cafe.campusLocation}</span>
            </p>
          </div>
        </div>

        <RatingChip value={cafe.rating} count={cafe.ratingCount} />
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        {cafe.description}
      </p>

      <div className="tile space-y-2.5 p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-muted-foreground">
            Kitchen queue load
          </span>
          <span className="font-semibold text-foreground tabular-nums">
            {cafe.activeOrders}/{cafe.maxConcurrentOrders} active
          </span>
        </div>
        <Progress value={loadPercent} className="gap-0" />
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={cafe.isOpen ? "success" : "destructive"}>
            <span className="size-1.5 rounded-full bg-current" />
            {cafe.isOpen ? `~${cafe.queueWaitMinutes} min wait` : "Paused"}
          </Badge>
          {cafe.badge && <Badge variant="brand">{cafe.badge}</Badge>}
        </div>

        <span className="icon-btn size-9 shrink-0 group-hover/card:bg-ink-surface group-hover/card:text-ink-foreground">
          <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
        </span>
      </div>

      <div className="sr-only">
        <HugeiconsIcon icon={Clock01Icon} />
      </div>
    </Card>
  )
}
