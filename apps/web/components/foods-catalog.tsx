"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cancel01Icon,
  Clock01Icon,
  Coffee01Icon,
  Dish01Icon,
  FilterHorizontalIcon,
  FireIcon,
  Restaurant01Icon,
  Search01Icon,
  SparklesIcon,
  StarIcon,
  Store01Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"
import { FoodCard } from "@/components/food-card"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useStorefront } from "@/components/storefront-provider"
import { CATEGORIES, SAMPLE_CAFES, SAMPLE_FOODS } from "@/lib/ui-sample-data"

const CATEGORY_ICONS: Record<string, typeof Dish01Icon> = {
  all: Store01Icon,
  breakfast: FireIcon,
  traditional: Dish01Icon,
  "fast-food": Restaurant01Icon,
  "hot-drinks": Coffee01Icon,
  pastries: SparklesIcon,
}

const PRICE_BANDS = [
  { min: "", max: "", label: "Any price" },
  { min: "", max: "100", label: "Under 100 ETB" },
  { min: "100", max: "200", label: "100 – 200 ETB" },
  { min: "200", max: "300", label: "200 – 300 ETB" },
  { min: "300", max: "", label: "300+ ETB" },
]

const WAIT_BANDS = [
  { value: "", label: "Any wait" },
  { value: "10", label: "≤ 10 min" },
  { value: "15", label: "≤ 15 min" },
  { value: "20", label: "≤ 20 min" },
]

const RATING_OPTIONS = ["", "4.5", "4", "3.5"]

const SORTS = [
  { value: "popular", label: "Most ordered" },
  { value: "fastest", label: "Fastest pickup" },
  { value: "rating", label: "Highest rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
]

const PAGE_SIZE = 6

export function FoodsCatalog() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const {
    compareIds,
    addToCart,
    toggleCompare,
    setActiveFood,
    getCartQuantity,
  } = useStorefront()

  const [filtersOpen, setFiltersOpen] = React.useState(false)
  const paginationSentinelRef = React.useRef<HTMLDivElement>(null)

  const q = searchParams.get("q") ?? ""
  const category = searchParams.get("category") ?? "all"
  const cafeSlug = searchParams.get("cafe") ?? ""
  const minPrice = searchParams.get("minPrice") ?? ""
  const maxPrice = searchParams.get("maxPrice") ?? ""
  const maxWait = searchParams.get("maxWait") ?? ""
  const minRating = searchParams.get("minRating") ?? ""
  const onSale = searchParams.get("onSale") === "true"
  const zeroFee = searchParams.get("zeroFee") === "true"
  const fastPrep = searchParams.get("fastPrep") === "true"
  const sort = searchParams.get("sort") ?? (q ? "relevance" : "popular")
  const pageParam = Number(searchParams.get("page") ?? "1")
  const currentPage =
    Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1

  const updateParams = React.useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString())
      Object.entries(patch).forEach(([key, value]) => {
        if (!value || (key === "category" && value === "all")) {
          next.delete(key)
        } else {
          next.set(key, value)
        }
      })
      if (!("page" in patch)) {
        next.delete("page")
      }
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [pathname, router, searchParams]
  )

  const clearAll = React.useCallback(() => {
    router.replace(pathname, { scroll: false })
  }, [pathname, router])

  const filteredFoods = React.useMemo(() => {
    const queryLower = q.trim().toLowerCase()
    const minSantim = minPrice ? Number(minPrice) * 100 : null
    const maxSantim = maxPrice ? Number(maxPrice) * 100 : null
    const maxWaitNum = maxWait ? Number(maxWait) : null
    const minRatingNum = minRating ? Number(minRating) : null

    const zeroFeeCafeIds = new Set(
      SAMPLE_CAFES.filter((c) => c.commissionMode === "CAFE_ABSORBS").map(
        (c) => c.id
      )
    )

    const filtered = SAMPLE_FOODS.filter((item) => {
      if (category !== "all" && item.categorySlug !== category) return false
      if (cafeSlug && item.cafeSlug !== cafeSlug) return false
      if (minSantim !== null && item.priceSantim < minSantim) return false
      if (maxSantim !== null && item.priceSantim > maxSantim) return false
      const totalWait = item.prepMinutes + item.queueWaitMinutes
      if (maxWaitNum !== null && totalWait > maxWaitNum) return false
      if (minRatingNum !== null && item.rating < minRatingNum) return false
      if (
        onSale &&
        !(
          item.originalPriceSantim &&
          item.originalPriceSantim > item.priceSantim
        )
      ) {
        return false
      }
      if (zeroFee && !zeroFeeCafeIds.has(item.cafeId)) return false
      if (fastPrep && item.prepMinutes > 8) return false

      if (queryLower) {
        const haystack =
          `${item.title} ${item.description} ${item.cafeName} ${item.categoryName}`.toLowerCase()
        if (!haystack.includes(queryLower)) return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      if (sort === "relevance" && queryLower) {
        const aTitle = a.title.toLowerCase().includes(queryLower) ? 1 : 0
        const bTitle = b.title.toLowerCase().includes(queryLower) ? 1 : 0
        if (aTitle !== bTitle) return bTitle - aTitle
      }
      if (sort === "fastest") {
        return (
          a.prepMinutes +
          a.queueWaitMinutes -
          (b.prepMinutes + b.queueWaitMinutes)
        )
      }
      if (sort === "rating") return b.rating - a.rating
      if (sort === "price_asc") return a.priceSantim - b.priceSantim
      if (sort === "price_desc") return b.priceSantim - a.priceSantim
      return b.ordersToday - a.ordersToday
    })
  }, [
    q,
    category,
    cafeSlug,
    minPrice,
    maxPrice,
    maxWait,
    minRating,
    onSale,
    zeroFee,
    fastPrep,
    sort,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredFoods.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const visibleFoods = filteredFoods.slice(0, safePage * PAGE_SIZE)

  React.useEffect(() => {
    const sentinel = paginationSentinelRef.current
    if (!sentinel || safePage >= totalPages) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return

        observer.disconnect()
        updateParams({ page: String(safePage + 1) })
      },
      { rootMargin: "320px" }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [safePage, totalPages, updateParams])

  const activeCategory = CATEGORIES.find((c) => c.slug === category)
  const activeCafe = SAMPLE_CAFES.find((c) => c.slug === cafeSlug)
  const priceBandKey = `${minPrice}-${maxPrice}`

  const hasActiveFilters = Boolean(
    q ||
    category !== "all" ||
    cafeSlug ||
    minPrice ||
    maxPrice ||
    maxWait ||
    minRating ||
    onSale ||
    zeroFee ||
    fastPrep
  )

  const pageTitle = q
    ? `“${q}”`
    : (activeCafe?.name ??
      (category !== "all" ? activeCategory?.name : undefined) ??
      "Everything on the menu")

  const pageEyebrow = q
    ? "Search results"
    : activeCafe
      ? "Cafe menu"
      : "Explore foods"

  const pageDescription =
    !q &&
    (activeCafe?.description ??
      activeCategory?.description ??
      "Browse freshly prepared campus meals, filter by wait time or price, and compare across cafes.")

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader
        activeNav="foods"
        searchQuery={q}
        onSearchChange={(value) => updateParams({ q: value })}
      />

      <main className="container-page flex-1 pt-6">
        <header className="mb-8">
          <p className="eyebrow mb-2">{pageEyebrow}</p>
          <h1 className="text-[38px] leading-[1.05] tracking-[-0.04em] sm:text-[54px]">
            {pageTitle}
          </h1>
          {pageDescription && (
            <p className="mt-2 max-w-2xl text-muted-foreground">
              {pageDescription}
            </p>
          )}
        </header>

        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          {/* Advanced Search & Filter Sidebar */}
          <aside className={cn("lg:block", filtersOpen ? "block" : "hidden")}>
            <div className="lg:sticky lg:top-24">
              <Card className="space-y-6 p-5">
                {/* Keyword Search */}
                <div>
                  <p className="eyebrow mb-2.5 px-1">Advanced search</p>
                  <div className="relative">
                    <HugeiconsIcon
                      icon={Search01Icon}
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      type="search"
                      value={q}
                      onChange={(e) => updateParams({ q: e.target.value })}
                      placeholder="Dish, ingredient, cafe…"
                      aria-label="Filter by keyword"
                      className="pr-9 pl-10"
                    />
                    {q && (
                      <button
                        type="button"
                        onClick={() => updateParams({ q: "" })}
                        aria-label="Clear search query"
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <HugeiconsIcon
                          icon={Cancel01Icon}
                          className="size-3.5"
                        />
                      </button>
                    )}
                  </div>
                </div>

                {/* Categories */}
                <div>
                  <p className="eyebrow mb-2.5 px-1">Category</p>
                  <div className="grid gap-1">
                    {CATEGORIES.map((c) => {
                      const Icon = CATEGORY_ICONS[c.slug] ?? Dish01Icon
                      const isActive = category === c.slug
                      return (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => updateParams({ category: c.slug })}
                          className={cn(
                            "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition",
                            isActive
                              ? "bg-ink-surface font-medium text-ink-foreground"
                              : "text-muted-foreground hover:bg-wash hover:text-foreground"
                          )}
                        >
                          <HugeiconsIcon
                            icon={Icon}
                            className="size-4 shrink-0 opacity-85"
                          />
                          <span className="flex-1">{c.name}</span>
                          <span className="text-xs tabular-nums opacity-60">
                            {c.itemCount}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Partner Cafe */}
                <div>
                  <p className="eyebrow mb-2.5 px-1">Partner cafe</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateParams({ cafe: "" })}
                      className={cn("chip", !cafeSlug && "chip-active")}
                    >
                      All cafes
                    </button>
                    {SAMPLE_CAFES.map((cafe) => (
                      <button
                        key={cafe.id}
                        type="button"
                        onClick={() => updateParams({ cafe: cafe.slug })}
                        className={cn(
                          "chip",
                          cafeSlug === cafe.slug && "chip-active"
                        )}
                      >
                        {cafe.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <p className="eyebrow mb-2.5 px-1">Price (ETB)</p>
                  <div className="flex flex-wrap gap-2">
                    {PRICE_BANDS.map((band) => {
                      const key = `${band.min}-${band.max}`
                      const active = priceBandKey === key
                      return (
                        <button
                          key={band.label}
                          type="button"
                          onClick={() =>
                            updateParams({
                              minPrice: band.min,
                              maxPrice: band.max,
                            })
                          }
                          aria-pressed={active}
                          className={cn("chip", active && "chip-active")}
                        >
                          {band.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Max Wait Time */}
                <div>
                  <p className="eyebrow mb-2.5 px-1">Max pickup wait</p>
                  <div className="flex flex-wrap gap-2">
                    {WAIT_BANDS.map((band) => {
                      const active = maxWait === band.value
                      return (
                        <button
                          key={band.label}
                          type="button"
                          onClick={() => updateParams({ maxWait: band.value })}
                          aria-pressed={active}
                          className={cn("chip", active && "chip-active")}
                        >
                          {band.value && (
                            <HugeiconsIcon
                              icon={Clock01Icon}
                              className="size-3"
                            />
                          )}
                          {band.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Rating */}
                <div>
                  <p className="eyebrow mb-2.5 px-1">Rating</p>
                  <div className="flex flex-wrap gap-2">
                    {RATING_OPTIONS.map((r) => {
                      const active = minRating === r
                      return (
                        <button
                          key={r || "any"}
                          type="button"
                          onClick={() => updateParams({ minRating: r })}
                          aria-pressed={active}
                          className={cn("chip", active && "chip-active")}
                        >
                          {r ? (
                            <>
                              <HugeiconsIcon
                                icon={StarIcon}
                                className="size-3 fill-chart-2 text-chart-2"
                              />
                              {r}+
                            </>
                          ) : (
                            "Any"
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Quick Toggles */}
                <div>
                  <p className="eyebrow mb-2.5 px-1">Quick filters</p>
                  <div className="grid gap-2">
                    <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-wash px-4 py-3 text-sm text-foreground">
                      <span>On sale / deals</span>
                      <Switch
                        checked={onSale}
                        onCheckedChange={(checked) =>
                          updateParams({ onSale: checked ? "true" : "" })
                        }
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-wash px-4 py-3 text-sm text-foreground">
                      <span>0 ETB fee cafes</span>
                      <Switch
                        checked={zeroFee}
                        onCheckedChange={(checked) =>
                          updateParams({ zeroFee: checked ? "true" : "" })
                        }
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-wash px-4 py-3 text-sm text-foreground">
                      <span>Fast prep (≤ 8m)</span>
                      <Switch
                        checked={fastPrep}
                        onCheckedChange={(checked) =>
                          updateParams({ fastPrep: checked ? "true" : "" })
                        }
                      />
                    </label>
                  </div>
                </div>
              </Card>
            </div>
          </aside>

          {/* Main Foods Grid */}
          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-card py-2 pr-2 pl-5 shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.04]">
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="ink"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setFiltersOpen((o) => !o)}
                >
                  <HugeiconsIcon
                    icon={FilterHorizontalIcon}
                    className="size-3.5"
                  />
                  Filters
                </Button>

                <p className="text-sm font-medium text-foreground tabular-nums">
                  {filteredFoods.length}{" "}
                  {filteredFoods.length === 1 ? "dish" : "dishes"}
                </p>

                {hasActiveFilters && (
                  <Button variant="ghost" size="xs" onClick={clearAll}>
                    <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" />
                    Clear filters
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="hidden sm:inline">Sort</span>
                <Select
                  value={sort}
                  onValueChange={(value) =>
                    value && updateParams({ sort: value })
                  }
                >
                  <SelectTrigger size="sm" className="rounded-full bg-wash">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {q && <SelectItem value="relevance">Best match</SelectItem>}
                    {SORTS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {visibleFoods.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <HugeiconsIcon icon={Dish01Icon} />
                  </EmptyMedia>
                  <EmptyTitle>Nothing matches those filters</EmptyTitle>
                  <EmptyDescription>
                    Try broadening your price band, wait limit, or keyword
                    search to see more campus dishes.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button variant="ink" onClick={clearAll}>
                    Clear all filters
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {visibleFoods.map((item) => (
                  <FoodCard
                    key={item.id}
                    item={item}
                    inCartQuantity={getCartQuantity(item.id)}
                    isCompared={compareIds.includes(item.id)}
                    onAddToCart={addToCart}
                    onToggleCompare={toggleCompare}
                    onSelect={setActiveFood}
                  />
                ))}
              </div>
            )}

            {filteredFoods.length > 0 && (
              <div className="mt-10 flex flex-col items-center gap-3">
                <p
                  className="text-sm text-muted-foreground tabular-nums"
                  aria-live="polite"
                >
                  Showing {visibleFoods.length} of {filteredFoods.length} dishes
                </p>
                {visibleFoods.length < filteredFoods.length ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        updateParams({ page: String(safePage + 1) })
                      }
                    >
                      Load more foods
                    </Button>
                    <div
                      ref={paginationSentinelRef}
                      className="h-px w-full"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    You&apos;ve reached the end of the menu.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
