"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle02Icon,
  Coffee01Icon,
  Dish01Icon,
  FireIcon,
  QrCodeIcon,
  Restaurant01Icon,
  Search01Icon,
  SparklesIcon,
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
import { PriceTag } from "@workspace/ui/components/price-tag"
import { SectionHeader } from "@workspace/ui/components/section-header"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { OrderStatusBadge } from "@workspace/ui/components/status-badge"
import { cn } from "@workspace/ui/lib/utils"
import { CafeCard } from "@/components/cafe-card"
import { FoodCard } from "@/components/food-card"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useStorefront } from "@/components/storefront-provider"
import { CATEGORIES, SAMPLE_CAFES, SAMPLE_FOODS } from "@/lib/ui-sample-data"

const QUICK_SEARCHES = ["Chechebsa", "Burger", "Beyaynetu", "Macchiato"]

const CATEGORY_ICONS: Record<string, typeof Dish01Icon> = {
  all: Store01Icon,
  breakfast: FireIcon,
  traditional: Dish01Icon,
  "fast-food": Restaurant01Icon,
  "hot-drinks": Coffee01Icon,
  pastries: SparklesIcon,
}

type SortOption = "popular" | "fastest" | "price_asc" | "rating"

export function StorefrontHome() {
  const router = useRouter()
  const {
    compareIds,
    addToCart,
    toggleCompare,
    setActiveFood,
    openCompareDialog,
    getCartQuantity,
  } = useStorefront()

  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedCategory, setSelectedCategory] = React.useState("all")
  const [sortBy, setSortBy] = React.useState<SortOption>("popular")

  const filteredFoods = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = SAMPLE_FOODS.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categorySlug === selectedCategory
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.cafeName.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      return matchesCategory && matchesQuery
    })

    return [...list]
      .sort((a, b) => {
        if (sortBy === "fastest") {
          return (
            a.prepMinutes +
            a.queueWaitMinutes -
            (b.prepMinutes + b.queueWaitMinutes)
          )
        }
        if (sortBy === "price_asc") return a.priceSantim - b.priceSantim
        if (sortBy === "rating") return b.rating - a.rating
        return b.ordersToday - a.ordersToday
      })
      .slice(0, 8)
  }, [searchQuery, selectedCategory, sortBy])

  function handleHeroSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const q = searchQuery.trim()
    router.push(q ? `/foods?q=${encodeURIComponent(q)}` : "/foods")
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader
        activeNav="home"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="flex-1">
        {/* Rounded food photo hero; the site header stays separate above it. */}
        <section className="container-page pt-4">
          <div className="relative isolate flex min-h-[750px] animate-rise items-center overflow-hidden rounded-[var(--radius-card)] bg-card shadow-[var(--shadow-card)] sm:min-h-[675px]">
            <Image
              src="/hero-campus-food.png"
              alt="Ethiopian injera platter served with pasta and colorful drinks"
              fill
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1320px) 100vw, 1320px"
              className="object-cover object-[66%_center] sm:object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-background/50 via-background/20 to-transparent"
            />

            <div className="relative z-10 w-full max-w-[670px] p-6 sm:p-10 lg:p-14">
              <h1 className="max-w-[13ch] text-[42px] leading-[1.02] tracking-[-0.045em] sm:text-[60px]">
                Good food, without the queue.{" "}
                <span className="text-brand-gradient">ontime</span>.
              </h1>

              <p className="mt-5 max-w-[48ch] text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]">
                Find firfir, shiro, coffee, and campus favorites. Order ahead
                and pick up when it suits you.
              </p>

              {/* Inline Hero Search */}
              <form
                className="mt-7 flex items-center gap-2 rounded-full bg-card/90 p-1.5 pl-5 shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.06] backdrop-blur-md transition focus-within:shadow-[var(--shadow-lift)] focus-within:ring-4 focus-within:ring-primary/15"
                onSubmit={handleHeroSearchSubmit}
              >
                <HugeiconsIcon
                  icon={Search01Icon}
                  className="size-[18px] shrink-0 text-primary"
                />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search firfir, shiro, coffee…"
                  aria-label="Search campus food"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  aria-label="Search menu"
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-ink-surface text-ink-foreground transition hover:bg-primary hover:text-primary-foreground"
                >
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    className="size-[18px]"
                  />
                </button>
              </form>

              <div className="mt-4 flex flex-wrap gap-2">
                {QUICK_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() =>
                      router.push(`/foods?q=${encodeURIComponent(term)}`)
                    }
                    className="chip"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Category Shelf */}
        <section className="container-page mt-18">
          <SectionHeader
            eyebrow="Browse by craving"
            title="Pick your shelf"
            action={
              <Link
                href="/foods"
                className="group flex shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
              >
                <span className="hidden sm:inline">Explore all</span>
                <span className="icon-btn size-10 group-hover:bg-ink-surface group-hover:text-ink-foreground">
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
                </span>
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.slug] ?? Dish01Icon
              const isSelected = selectedCategory === category.slug
              return (
                <button
                  key={category.slug}
                  type="button"
                  onClick={() => setSelectedCategory(category.slug)}
                  className={cn(
                    "group/cat surface-card flex flex-col gap-5 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]",
                    isSelected && "ring-2 ring-primary"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-11 place-items-center rounded-full transition",
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-[var(--shadow-glow)]"
                        : "bg-wash text-foreground group-hover/cat:bg-primary group-hover/cat:text-primary-foreground"
                    )}
                  >
                    <HugeiconsIcon
                      icon={Icon}
                      className="size-5"
                      strokeWidth={1.8}
                    />
                  </span>
                  <span>
                    <span className="block font-heading text-sm leading-tight font-semibold">
                      {category.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {category.itemCount} items
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Food Grid */}
        <section className="container-page mt-18" id="compare">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-1">Fresh from campus kitchens</p>
              <h2 className="text-[26px] leading-tight sm:text-[34px]">
                {searchQuery
                  ? `Results for “${searchQuery}”`
                  : (CATEGORIES.find((c) => c.slug === selectedCategory)
                      ?.name ?? "Popular right now")}
              </h2>
            </div>

            <div className="flex items-center gap-3 rounded-full bg-card py-1.5 pr-2 pl-4 shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.04]">
              <Link
                href="/foods"
                className="text-xs font-medium text-primary hover:underline"
              >
                All {SAMPLE_FOODS.length} dishes →
              </Link>
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as SortOption)}
              >
                <SelectTrigger size="sm" className="rounded-full bg-wash">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Most ordered</SelectItem>
                  <SelectItem value="fastest">Fastest pickup</SelectItem>
                  <SelectItem value="price_asc">Lowest price</SelectItem>
                  <SelectItem value="rating">Highest rated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {filteredFoods.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HugeiconsIcon icon={Dish01Icon} />
                </EmptyMedia>
                <EmptyTitle>No dishes match your filter</EmptyTitle>
                <EmptyDescription>
                  Try clearing your search or switching back to all campus
                  categories.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  variant="ink"
                  onClick={() => {
                    setSearchQuery("")
                    setSelectedCategory("all")
                  }}
                >
                  Reset filters
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredFoods.map((item) => (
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
        </section>

        {/* Partner Cafes */}
        <section className="container-page mt-20" id="cafes">
          <SectionHeader
            eyebrow="Live kitchen status"
            title="Partnered campus cafes"
          />
          <div className="grid gap-5 md:grid-cols-3">
            {SAMPLE_CAFES.map((cafe) => (
              <CafeCard
                key={cafe.id}
                cafe={cafe}
                onSelect={(selected) =>
                  router.push(
                    `/foods?cafe=${encodeURIComponent(selected.slug)}`
                  )
                }
              />
            ))}
          </div>
        </section>

        {/* Dual-Side Cafe Operations Showcase Band */}
        <section className="container-page mt-20 grid gap-5 lg:grid-cols-12">
          <Card
            variant="dark"
            className="relative justify-between gap-6 p-8 sm:p-10 lg:col-span-7"
          >
            <div
              className="pointer-events-none absolute -right-24 -bottom-32 size-96 rounded-full opacity-45 blur-3xl"
              style={{ background: "var(--gradient-brand)" }}
            />
            <div className="relative">
              <p className="text-[13px] font-medium text-white/50">
                For cafe teams
              </p>
              <h2 className="mt-3 max-w-[18ch] text-[34px] leading-[1.05] text-white sm:text-[46px]">
                Run lunch rush without counter chaos.
              </h2>
              <p className="mt-4 max-w-md text-white/65">
                Verify Telebirr &amp; bank transfer screenshots in one tap,
                advance kitchen prep stages, and scan student QR pickup codes at
                the window.
              </p>
            </div>

            <div className="relative flex flex-wrap gap-3 pt-4">
              <Link
                href="/foods"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-obsidian shadow-[var(--shadow-pop)] transition hover:bg-white/90"
              >
                <HugeiconsIcon icon={QrCodeIcon} className="size-4" />
                Browse Full Menu
              </Link>
              <Button
                variant="outline"
                size="lg"
                className="border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
                onClick={openCompareDialog}
              >
                Open Compare Demo
              </Button>
            </div>
          </Card>

          <Card className="gap-5 p-6 sm:p-7 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-medium text-muted-foreground">
                TICKET #ONT-4821
              </span>
              <OrderStatusBadge status="ALMOST_READY" />
            </div>

            <div>
              <p className="font-heading text-2xl font-semibold tracking-[-0.03em]">
                Abebe Kebede · 1× Special Chechebsa
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Student Lounge Cafe · Telebirr ref TXN-904182
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {["ASAP pickup", "Verified paid", "QR ready"].map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full bg-wash px-3 py-1 text-[13px] font-medium text-foreground"
                >
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-3.5 text-success"
                  />
                  {tag}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="tile p-4">
                <p className="text-xs text-muted-foreground">Order total</p>
                <PriceTag santim={19000} size="md" className="mt-1" />
              </div>
              <div className="tile p-4">
                <p className="text-xs text-muted-foreground">Pickup code</p>
                <p className="mt-1 font-mono text-lg font-bold tracking-wider">
                  ONT-7K2
                </p>
              </div>
            </div>

            <div className="rounded-[var(--radius-inner)] bg-brand-soft p-4 text-[13px] leading-relaxed text-brand-soft-foreground">
              Push notification fires 5 minutes before ready so the student
              walks up right as food hits the counter.
            </div>
          </Card>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
