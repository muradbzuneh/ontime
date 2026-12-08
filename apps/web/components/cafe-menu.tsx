"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon, Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { CafeWorkspace } from "@/components/cafe-workspace"
import { FoodCard } from "@/components/food-card"
import { CATEGORIES } from "@/lib/ui-sample-data"
import { useCafeMenuItems } from "@/lib/cafe-menu-store"
import { cn } from "@workspace/ui/lib/utils"

type AvailabilityFilter = "all" | "available" | "paused"

export function CafeMenu() {
  const router = useRouter()
  const { items, setItems, loaded } = useCafeMenuItems()
  const [category, setCategory] = React.useState("all")
  const [availability, setAvailability] =
    React.useState<AvailabilityFilter>("all")
  const [query, setQuery] = React.useState("")
  const [notice, setNotice] = React.useState("")

  const visible = items.filter((item) => {
    const matchesCategory = category === "all" || item.categorySlug === category
    const matchesAvailability =
      availability === "all" ||
      (availability === "available" && item.isAvailable) ||
      (availability === "paused" && !item.isAvailable)
    const search = query.trim().toLowerCase()
    const matchesSearch =
      !search ||
      item.title.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search)
    return matchesCategory && matchesAvailability && matchesSearch
  })

  function toggleAvailability(id: string) {
    const item = items.find((entry) => entry.id === id)
    if (!item) return
    setItems((current) =>
      current.map((entry) =>
        entry.id === id ? { ...entry, isAvailable: !entry.isAvailable } : entry
      )
    )
    setNotice(
      `${item.title} ${item.isAvailable ? "paused" : "available"} on the public menu`
    )
  }

  const availableCount = items.filter((item) => item.isAvailable).length

  return (
    <CafeWorkspace active="menu">
      <main className="mx-auto max-w-[1500px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 xl:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold tracking-[0.14em] text-primary">
              YOUR CAFE
            </div>
            <h1 className="mt-2 font-heading text-[36px] font-semibold tracking-[-0.045em]">
              Menu management
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              See each dish the way customers see it, then keep your menu fresh.
            </p>
          </div>
          <Button variant="brand" onClick={() => router.push("/cafe/menu/new")}>
            <HugeiconsIcon icon={Add01Icon} className="size-4" /> Create menu
            item
          </Button>
        </div>

        <section className="mt-7 grid gap-3 sm:grid-cols-3">
          <MenuSummary
            label="Menu items"
            value={items.length.toString()}
            detail="Across your cafe categories"
          />
          <MenuSummary
            label="Available now"
            value={availableCount.toString()}
            detail="Shown on the public menu"
          />
          <MenuSummary
            label="Temporarily paused"
            value={(items.length - availableCount).toString()}
            detail="Can be switched on anytime"
          />
        </section>

        {notice && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success"
          >
            <HugeiconsIcon icon={Tick02Icon} className="size-4" />
            {notice}
            <button
              type="button"
              className="ml-auto text-xs underline"
              onClick={() => setNotice("")}
            >
              Dismiss
            </button>
          </div>
        )}

        <section className="mt-7">
          <div className="mb-4 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div className="flex gap-1 overflow-x-auto rounded-full bg-wash p-1">
              <FilterButton
                active={availability === "all"}
                onClick={() => setAvailability("all")}
              >
                All items
              </FilterButton>
              <FilterButton
                active={availability === "available"}
                onClick={() => setAvailability("available")}
              >
                Available
              </FilterButton>
              <FilterButton
                active={availability === "paused"}
                onClick={() => setAvailability("paused")}
              >
                Paused
              </FilterButton>
              <span className="mx-1 my-1 w-px shrink-0 bg-border" />
              {CATEGORIES.filter((item) => item.slug !== "all").map((item) => (
                <FilterButton
                  key={item.slug}
                  active={category === item.slug}
                  onClick={() =>
                    setCategory(category === item.slug ? "all" : item.slug)
                  }
                >
                  {item.name}
                </FilterButton>
              ))}
            </div>
            <div className="relative w-full shrink-0 sm:max-w-[260px]">
              <HugeiconsIcon
                icon={Search01Icon}
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search your menu…"
                aria-label="Search menu items"
                className="h-10 w-full rounded-full bg-card pr-4 pl-10 text-sm shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.04] outline-none placeholder:text-muted-foreground focus:ring-4 focus:ring-primary/15"
              />
            </div>
          </div>

          {!loaded ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              Loading your menu…
            </div>
          ) : visible.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {visible.map((item) => (
                <div
                  key={item.id}
                  className={cn(!item.isAvailable && "opacity-70")}
                >
                  <FoodCard
                    item={item}
                    managementAction={{
                      label: "Edit",
                      onClick: () =>
                        router.push(
                          `/cafe/menu/new?edit=${encodeURIComponent(item.id)}`
                        ),
                    }}
                  />
                  <div className="-mt-2 flex items-center justify-between rounded-b-[var(--radius-card)] bg-card px-4 pt-2 pb-3 shadow-[var(--shadow-card)]">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-semibold",
                        item.isAvailable
                          ? "text-success"
                          : "text-muted-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          item.isAvailable
                            ? "bg-success"
                            : "bg-muted-foreground"
                        )}
                      />
                      {item.isAvailable ? "Available to order" : "Paused"}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleAvailability(item.id)}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      {item.isAvailable ? "Pause item" : "Make available"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card className="rounded-[var(--radius-card)] border-0 p-10 text-center shadow-[var(--shadow-card)]">
              <p className="font-heading text-lg font-semibold">
                No items match those filters
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try clearing a category or searching another dish.
              </p>
            </Card>
          )}
        </section>

        <Card className="mt-8 flex flex-col gap-4 rounded-[var(--radius-card)] border-0 bg-gradient-to-r from-brand-soft to-card p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <div className="text-xs font-semibold tracking-[0.12em] text-primary">
              MENU TIP
            </div>
            <h2 className="mt-1 font-heading text-lg font-semibold">
              Show customers your best sellers
            </h2>
            <p className="mt-1 max-w-[56ch] text-xs leading-relaxed text-muted-foreground">
              Add great photos, helpful dietary tags, and realistic prep times
              to help customers choose with confidence.
            </p>
          </div>
          <Button variant="white" onClick={() => router.push("/cafe/menu/new")}>
            Create a dish <HugeiconsIcon icon={Add01Icon} className="size-4" />
          </Button>
        </Card>
      </main>
    </CafeWorkspace>
  )
}

function MenuSummary({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail: string
}) {
  return (
    <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)]">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em]">
        {value}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{detail}</div>
    </Card>
  )
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition",
        active
          ? "bg-card text-foreground shadow-[var(--shadow-pop)]"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}
