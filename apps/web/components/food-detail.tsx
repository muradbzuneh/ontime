"use client"

import * as React from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  ArrowLeft01Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  FireIcon,
  GitCompareIcon,
  InformationCircleIcon,
  Leaf01Icon,
  Location01Icon,
  MilkIcon,
  Remove01Icon,
  Share01Icon,
  ShoppingBag01Icon,
  Store01Icon,
  Tick02Icon,
  Timer01Icon,
  Wallet01Icon,
  WheatIcon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Card } from "@workspace/ui/components/card"
import { FoodImage } from "@workspace/ui/components/food-artwork"
import { PriceTag, formatEtbAmount } from "@workspace/ui/components/price-tag"
import { Progress } from "@workspace/ui/components/progress"
import { RatingChip, RatingStars } from "@workspace/ui/components/rating"
import { Separator } from "@workspace/ui/components/separator"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"
import { FoodCard } from "@/components/food-card"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { useStorefront } from "@/components/storefront-provider"
import { getFoodDetail, getRatingBreakdown } from "@/lib/food-detail"
import {
  SAMPLE_CAFES,
  SAMPLE_FOODS,
  getCustomerCommissionSantim,
  type FoodCardItem,
} from "@/lib/ui-sample-data"

export interface FoodDetailProps {
  food: FoodCardItem
}

const SPICE_TONE: Record<string, string> = {
  None: "text-muted-foreground",
  Mild: "text-success",
  Medium: "text-warning",
  Hot: "text-destructive",
}

export function FoodDetail({ food }: FoodDetailProps) {
  const { addToCart, getCartQuantity, toggleCompare, compareIds, activeCafe } =
    useStorefront()

  const [quantity, setQuantity] = React.useState(1)
  const [justAdded, setJustAdded] = React.useState(false)
  const [shareLabel, setShareLabel] = React.useState("Share")

  const cafe = SAMPLE_CAFES.find((item) => item.id === food.cafeId)
  const detail = getFoodDetail(food)
  const ratingBreakdown = getRatingBreakdown(food)
  const inCart = getCartQuantity(food.id)
  const totalEta = food.prepMinutes + food.queueWaitMinutes
  const feeSantim = cafe ? getCustomerCommissionSantim(cafe.commissionMode) : 0
  const isCompared = compareIds.includes(food.id)
  const savingsSantim =
    food.originalPriceSantim && food.originalPriceSantim > food.priceSantim
      ? food.originalPriceSantim - food.priceSantim
      : 0

  const sameCafe = React.useMemo(
    () =>
      SAMPLE_FOODS.filter(
        (item) => item.cafeId === food.cafeId && item.id !== food.id
      )
        .sort((a, b) => b.ordersToday - a.ordersToday)
        .slice(0, 3),
    [food.cafeId, food.id]
  )

  const pairings = React.useMemo(() => {
    const byCategory = SAMPLE_FOODS.filter(
      (item) => item.id !== food.id && item.categorySlug === food.categorySlug
    ).sort((a, b) => b.ordersToday - a.ordersToday)

    const popular = SAMPLE_FOODS.filter(
      (item) => item.id !== food.id && item.cafeId !== food.cafeId
    ).sort((a, b) => b.rating - a.rating || b.ordersToday - a.ordersToday)

    const seen = new Set<string>()
    return [...byCategory, ...popular]
      .filter((item) => {
        if (seen.has(item.id)) return false
        seen.add(item.id)
        return true
      })
      .slice(0, 4)
  }, [food.categorySlug, food.cafeId, food.id])

  function handleAddToCart() {
    const added = addToCart(food, quantity)
    if (added && (!activeCafe || activeCafe.id === food.cafeId)) {
      setJustAdded(true)
      window.setTimeout(() => setJustAdded(false), 1800)
    }
  }

  async function handleShare() {
    const url =
      typeof window !== "undefined" ? window.location.href : `/items/${food.id}`

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: food.title,
          text: food.description,
          url,
        })
        return
      }
      await navigator.clipboard?.writeText(url)
      setShareLabel("Link copied")
      window.setTimeout(() => setShareLabel("Share"), 2000)
    } catch {
      // The share sheet was dismissed; nothing to do.
    }
  }

  return (
    <div className="flex min-h-dvh flex-col pb-24 lg:pb-0">
      <SiteHeader activeNav="foods" />

      <main className="container-page flex-1 pt-4">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/foods" />}>
                  Foods
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink
                  render={<Link href={`/foods?cafe=${food.cafeSlug}`} />}
                >
                  {food.cafeName}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="line-clamp-1 max-w-[26ch]">
                  {food.title}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <Link
            href="/foods"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            Back to menu
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
          <Card className="relative order-1 p-2.5 lg:col-start-1 lg:row-start-1">
            <div className="relative overflow-hidden rounded-[var(--radius-inner)]">
              <FoodImage
                src={food.imageUrl}
                alt={food.title}
                seed={food.id}
                categorySlug={food.categorySlug}
                size="lg"
                className="aspect-[4/3] w-full sm:aspect-[16/10]"
              />

              <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-obsidian/85 px-3 py-1.5 text-xs font-semibold text-white tabular-nums backdrop-blur-md">
                  <HugeiconsIcon
                    icon={Clock01Icon}
                    className="size-3.5 text-chart-2"
                  />
                  ~{totalEta} min
                </span>
                {savingsSantim > 0 && (
                  <span className="inline-flex items-center rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm">
                    Save {formatEtbAmount(savingsSantim)}
                  </span>
                )}
                {food.tag && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs font-semibold text-foreground backdrop-blur-md">
                    <HugeiconsIcon
                      icon={CheckmarkCircle02Icon}
                      className="size-3.5 text-success"
                    />
                    {food.tag}
                  </span>
                )}
              </div>

              <div className="absolute right-4 bottom-4">
                <Badge variant="ink" size="lg">
                  <HugeiconsIcon icon={Store01Icon} className="size-3.5" />
                  {food.cafeName}
                </Badge>
              </div>
            </div>
          </Card>

          <div className="order-3 grid gap-3 sm:grid-cols-3 lg:col-start-1 lg:row-start-2">
            <div className="tile p-4">
              <HugeiconsIcon
                icon={Timer01Icon}
                className="size-5 text-primary"
                strokeWidth={1.8}
              />
              <p className="numeral mt-3 text-xl">{food.prepMinutes} min</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Kitchen prep
              </p>
            </div>
            <div className="tile p-4">
              <HugeiconsIcon
                icon={Clock01Icon}
                className="size-5 text-primary"
                strokeWidth={1.8}
              />
              <p className="numeral mt-3 text-xl">
                {food.queueWaitMinutes} min
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Current queue
              </p>
            </div>
            <div className="tile p-4">
              <HugeiconsIcon
                icon={Wallet01Icon}
                className="size-5 text-primary"
                strokeWidth={1.8}
              />
              <p className="numeral mt-3 text-xl">
                {feeSantim === 0 ? "0 ETB" : formatEtbAmount(feeSantim)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {feeSantim === 0 ? "Fee covered by cafe" : "Service fee"}
              </p>
            </div>
          </div>

          <Card className="order-4 p-5 sm:p-7 lg:col-start-1 lg:row-start-3">
            <Tabs defaultValue="overview" className="gap-6">
              <TabsList variant="segmented" className="w-full">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
                <TabsTrigger value="cafe">The cafe</TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
                  <div>
                    <h2 className="text-xl">What makes it good</h2>
                    <ul className="mt-3 space-y-2.5">
                      {detail.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                        >
                          <HugeiconsIcon
                            icon={CheckmarkCircle02Icon}
                            className="mt-0.5 size-4 shrink-0 text-success"
                          />
                          {highlight}
                        </li>
                      ))}
                    </ul>

                    <h3 className="mt-6 text-base">What&apos;s in it</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {detail.ingredients.map((ingredient) => (
                        <span
                          key={ingredient}
                          className="inline-flex items-center gap-1.5 rounded-full bg-wash px-3 py-1.5 text-[13px] text-foreground"
                        >
                          <HugeiconsIcon
                            icon={Leaf01Icon}
                            className="size-3.5 text-success"
                          />
                          {ingredient}
                        </span>
                      ))}
                    </div>

                    <h3 className="mt-6 text-base">How pickup works</h3>
                    <ol className="mt-3 grid gap-2.5 sm:grid-cols-3">
                      {[
                        {
                          title: "Add & pay",
                          body: `Pay ${food.cafeName} directly by Telebirr or bank transfer.`,
                        },
                        {
                          title: "Kitchen preps",
                          body: `About ${food.prepMinutes} minutes of cooking, then packed for travel.`,
                        },
                        {
                          title: "Grab & go",
                          body: "Show your pickup code at the counter when the app says ready.",
                        },
                      ].map((step, index) => (
                        <li key={step.title} className="tile p-3.5">
                          <span className="grid size-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                            {index + 1}
                          </span>
                          <p className="mt-2 text-[13px] font-semibold text-foreground">
                            {step.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {step.body}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="space-y-3">
                    <div className="tile p-4">
                      <p className="eyebrow">Spice level</p>
                      <p
                        className={cn(
                          "mt-1.5 flex items-center gap-1.5 font-heading text-lg font-semibold",
                          SPICE_TONE[detail.spiceLevel]
                        )}
                      >
                        <HugeiconsIcon icon={FireIcon} className="size-4" />
                        {detail.spiceLevel}
                      </p>
                      <Separator className="my-3" />
                      <p className="eyebrow">Portion</p>
                      <p className="mt-1 text-sm font-medium text-foreground">
                        {detail.portion}
                      </p>
                      <Separator className="my-3" />
                      <p className="eyebrow">Packaging</p>
                      <p className="mt-1 text-sm font-medium text-foreground">
                        {detail.packaging}
                      </p>
                    </div>

                    <div className="rounded-[var(--radius-inner)] bg-warning-soft p-4">
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-warning">
                        <HugeiconsIcon
                          icon={InformationCircleIcon}
                          className="size-4"
                        />
                        Allergens
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {detail.allergens.map((allergen) => (
                          <span
                            key={allergen}
                            className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[11px] font-medium text-foreground"
                          >
                            {allergen === "Milk" ? (
                              <HugeiconsIcon
                                icon={MilkIcon}
                                className="size-3"
                              />
                            ) : (
                              <HugeiconsIcon
                                icon={WheatIcon}
                                className="size-3"
                              />
                            )}
                            {allergen}
                          </span>
                        ))}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-warning">
                        Prepared in a shared campus kitchen. Tell the cafe about
                        allergies before ordering.
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="reviews">
                <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
                  <div className="tile h-fit p-5">
                    <p className="numeral text-5xl">{food.rating.toFixed(1)}</p>
                    <RatingStars
                      value={food.rating}
                      size="lg"
                      className="mt-2"
                      showValue={false}
                    />
                    <p className="mt-2 text-xs text-muted-foreground">
                      Based on {food.ratingCount} verified pickups
                    </p>

                    <div className="mt-4 space-y-1.5">
                      {ratingBreakdown.map((value, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums"
                        >
                          <span className="w-3">{5 - index}</span>
                          <Progress
                            value={value}
                            className="flex-1 gap-0 [&_[data-slot=progress-track]]:h-1.5"
                          />
                          <span className="w-8 text-right">{value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {detail.reviews.map((review) => (
                      <article
                        key={review.id}
                        className="rounded-[var(--radius-inner)] bg-wash p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 place-items-center rounded-full bg-card font-heading text-sm font-semibold text-foreground shadow-xs">
                              {review.author.charAt(0)}
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                {review.author}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Verified {review.role.toLowerCase()} ·{" "}
                                {review.timeAgo}
                              </p>
                            </div>
                          </div>
                          <RatingChip value={review.rating} />
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                          {review.body}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {review.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </article>
                    ))}
                    <p className="text-xs text-muted-foreground">
                      Reviews are only collected after a completed pickup, so
                      scores reflect real campus orders.
                    </p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="cafe">
                {cafe ? (
                  <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={cafe.isOpen ? "success" : "destructive"}
                        >
                          <span className="size-1.5 rounded-full bg-current" />
                          {cafe.isOpen ? "Open now" : "Paused"}
                        </Badge>
                        {cafe.badge && (
                          <Badge variant="brand">{cafe.badge}</Badge>
                        )}
                        <RatingChip
                          value={cafe.rating}
                          count={cafe.ratingCount}
                        />
                      </div>
                      <h2 className="mt-3 text-2xl">{cafe.name}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {cafe.description}
                      </p>
                      <p className="mt-3 flex items-center gap-1.5 text-sm text-foreground">
                        <HugeiconsIcon
                          icon={Location01Icon}
                          className="size-4 text-primary"
                        />
                        {cafe.campusLocation}
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <HugeiconsIcon icon={Clock01Icon} className="size-4" />
                        Mon – Sat · 7:30 AM – 8:00 PM · Closed Sunday
                      </p>
                      <Link
                        href={`/foods?cafe=${cafe.slug}`}
                        className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-ink-surface px-4 text-sm font-medium text-ink-foreground transition hover:opacity-90"
                      >
                        View full cafe menu
                        <HugeiconsIcon
                          icon={ArrowUpRight01Icon}
                          className="size-4"
                        />
                      </Link>
                    </div>

                    <div className="tile space-y-4 p-5">
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-muted-foreground">
                            Kitchen queue right now
                          </span>
                          <span className="font-semibold text-foreground tabular-nums">
                            {cafe.activeOrders}/{cafe.maxConcurrentOrders}
                          </span>
                        </div>
                        <Progress
                          value={Math.min(
                            100,
                            Math.round(
                              (cafe.activeOrders / cafe.maxConcurrentOrders) *
                                100
                            )
                          )}
                          className="mt-2 gap-0"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-2xl bg-card p-3">
                          <p className="text-[11px] text-muted-foreground">
                            Live queue
                          </p>
                          <p className="numeral mt-1 text-lg">
                            ~{cafe.queueWaitMinutes} min
                          </p>
                        </div>
                        <div className="rounded-2xl bg-card p-3">
                          <p className="text-[11px] text-muted-foreground">
                            Service fee
                          </p>
                          <p className="numeral mt-1 text-lg">
                            {feeSantim === 0
                              ? "0 ETB"
                              : formatEtbAmount(feeSantim)}
                          </p>
                        </div>
                      </div>
                      <p className="rounded-2xl bg-brand-soft p-3 text-xs leading-relaxed text-brand-soft-foreground">
                        Your payment goes straight to {cafe.name}. ontime.et
                        never holds cafe money.
                      </p>
                    </div>
                  </div>
                ) : null}
              </TabsContent>
            </Tabs>
          </Card>

          <aside className="order-2 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start">
            <Card className="gap-0 p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="brand">{food.categoryName}</Badge>
                <RatingChip value={food.rating} count={food.ratingCount} />
              </div>

              <h1 className="mt-4 text-[32px] leading-[1.05] tracking-[-0.04em] sm:text-[36px]">
                {food.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {food.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <RatingStars value={food.rating} showValue={false} />
                <span className="tabular-nums">
                  {food.rating.toFixed(1)} · {food.ratingCount} reviews
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {food.ordersToday} ordered today
                </span>
              </div>

              <Separator className="my-5" />

              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Price</p>
                  <PriceTag
                    santim={food.priceSantim}
                    originalSantim={food.originalPriceSantim}
                    size="lg"
                    className="mt-1"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {feeSantim === 0
                      ? "No service fee — covered by the cafe"
                      : `+ ${formatEtbAmount(feeSantim)} service fee`}
                  </p>
                </div>
                {savingsSantim > 0 && (
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-soft-foreground">
                    You save {formatEtbAmount(savingsSantim)}
                  </span>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-[var(--radius-inner)] bg-wash px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Quantity
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {detail.portion} · Ready in ~{totalEta} min
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-full bg-card p-1 shadow-[var(--shadow-pop)]">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) => Math.max(1, current - 1))
                    }
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-wash hover:text-foreground disabled:opacity-35"
                  >
                    <HugeiconsIcon icon={Remove01Icon} className="size-4" />
                  </button>
                  <span
                    className="w-8 text-center text-sm font-semibold tabular-nums"
                    aria-live="polite"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) => Math.min(9, current + 1))
                    }
                    disabled={quantity >= 9}
                    aria-label="Increase quantity"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-wash hover:text-foreground disabled:opacity-35"
                  >
                    <HugeiconsIcon icon={Add01Icon} className="size-4" />
                  </button>
                </div>
              </div>

              <Button
                variant="brand"
                size="lg"
                className="mt-3 w-full"
                onClick={handleAddToCart}
              >
                <HugeiconsIcon icon={ShoppingBag01Icon} className="size-4" />
                Add {quantity} to tray ·{" "}
                {formatEtbAmount(food.priceSantim * quantity)}
              </Button>

              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <Button
                  variant={isCompared ? "ink" : "outline"}
                  onClick={() => toggleCompare(food)}
                  aria-pressed={isCompared}
                >
                  <HugeiconsIcon
                    icon={isCompared ? Tick02Icon : GitCompareIcon}
                    className="size-4"
                  />
                  {isCompared ? "Comparing" : "Compare"}
                </Button>
                <Button variant="outline" onClick={handleShare}>
                  <HugeiconsIcon icon={Share01Icon} className="size-4" />
                  {shareLabel}
                </Button>
              </div>

              {(justAdded || inCart > 0) && (
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-success">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    className="size-3.5"
                  />
                  {justAdded
                    ? "Added — open your tray to check out"
                    : `${inCart} in your tray`}
                </p>
              )}

              <Separator className="my-5" />

              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground">
                  <HugeiconsIcon icon={Store01Icon} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-muted-foreground">Made by</p>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {food.cafeName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <HugeiconsIcon
                      icon={Location01Icon}
                      className="size-3 shrink-0"
                    />
                    <span className="truncate">{food.campusLocation}</span>
                  </p>
                </div>
                <Link
                  href={`/foods?cafe=${food.cafeSlug}`}
                  aria-label={`View ${food.cafeName} menu`}
                  className="icon-btn size-8 shrink-0"
                >
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
                </Link>
              </div>

              <div className="mt-4 space-y-2">
                {[
                  "Pay the cafe directly — no wallet top-up",
                  "Live queue updates until pickup",
                  "Cancel free before the kitchen starts",
                ].map((note) => (
                  <p
                    key={note}
                    className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"
                  >
                    <HugeiconsIcon
                      icon={CheckmarkCircle02Icon}
                      className="mt-0.5 size-3.5 shrink-0 text-success"
                    />
                    {note}
                  </p>
                ))}
              </div>
            </Card>
          </aside>
        </div>

        {sameCafe.length > 0 && (
          <section className="mt-16">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-1">From the same kitchen</p>
                <h2 className="text-[26px] leading-tight sm:text-[34px]">
                  More from {food.cafeName}
                </h2>
              </div>
              <Link
                href={`/foods?cafe=${food.cafeSlug}`}
                className="group flex shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
              >
                <span className="hidden sm:inline">Cafe menu</span>
                <span className="icon-btn size-10 group-hover:bg-ink-surface group-hover:text-ink-foreground">
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
                </span>
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {sameCafe.map((item) => (
                <FoodCard
                  key={item.id}
                  item={item}
                  href={`/items/${item.id}`}
                  inCartQuantity={getCartQuantity(item.id)}
                  isCompared={compareIds.includes(item.id)}
                  onAddToCart={addToCart}
                  onToggleCompare={toggleCompare}
                />
              ))}
            </div>
          </section>
        )}

        {pairings.length > 0 && (
          <section className="mt-16">
            <div className="mb-6">
              <p className="eyebrow mb-1">Students also order</p>
              <h2 className="text-[26px] leading-tight sm:text-[34px]">
                Pairs well with this dish
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {pairings.map((item) => (
                <FoodCard
                  key={item.id}
                  item={item}
                  href={`/items/${item.id}`}
                  inCartQuantity={getCartQuantity(item.id)}
                  isCompared={compareIds.includes(item.id)}
                  onAddToCart={addToCart}
                  onToggleCompare={toggleCompare}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />

      {/* Mobile sticky order bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-xl lg:hidden">
        <div className="container-page flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] text-muted-foreground">
              {food.cafeName} · ~{totalEta} min
            </p>
            <PriceTag santim={food.priceSantim * quantity} size="sm" />
          </div>
          <Button
            variant="brand"
            className="shrink-0"
            onClick={handleAddToCart}
          >
            <HugeiconsIcon icon={ShoppingBag01Icon} className="size-4" />
            Add {quantity} · {formatEtbAmount(food.priceSantim * quantity)}
          </Button>
        </div>
      </div>
    </div>
  )
}
