"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Image01Icon,
  InformationCircleIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { CafeWorkspace } from "@/components/cafe-workspace"
import { FoodCard } from "@/components/food-card"
import {
  useCafeMenuItems,
  makeCafeMenuItem,
  type CafeMenuItem,
} from "@/lib/cafe-menu-store"
import { CATEGORIES } from "@/lib/ui-sample-data"
import { cn } from "@workspace/ui/lib/utils"

const DIETARY_TAGS = ["Vegetarian", "Vegan", "Fasting", "Gluten free", "Spicy"]
const ALLERGENS = [
  "Dairy",
  "Eggs",
  "Peanuts",
  "Tree nuts",
  "Sesame",
  "Soy",
  "Wheat",
]

export function CafeMenuEditor() {
  const router = useRouter()
  const params = useSearchParams()
  const editId = params.get("edit")
  const { items, setItems, loaded } = useCafeMenuItems()
  const existing = editId ? items.find((item) => item.id === editId) : undefined
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [categorySlug, setCategorySlug] = React.useState("traditional")
  const [price, setPrice] = React.useState("")
  const [originalPrice, setOriginalPrice] = React.useState("")
  const [prepMinutes, setPrepMinutes] = React.useState("12")
  const [cost, setCost] = React.useState("")
  const [servingSize, setServingSize] = React.useState("1 portion")
  const [dietaryTags, setDietaryTags] = React.useState<string[]>([])
  const [allergenInfo, setAllergenInfo] = React.useState<string[]>([])
  const [allergenNotes, setAllergenNotes] = React.useState("")
  const [prepNotes, setPrepNotes] = React.useState("")
  const [stockLimit, setStockLimit] = React.useState("")
  const [availableFrom, setAvailableFrom] = React.useState("08:00")
  const [availableUntil, setAvailableUntil] = React.useState("20:00")
  const [available, setAvailable] = React.useState(true)
  const [featured, setFeatured] = React.useState(false)
  const [imageUrl, setImageUrl] = React.useState<string | undefined>()
  const [imageName, setImageName] = React.useState("")
  const [imageError, setImageError] = React.useState("")
  const [saved, setSaved] = React.useState(false)
  const category =
    CATEGORIES.find(
      (item) => item.slug === categorySlug && item.slug !== "all"
    ) ?? CATEGORIES[2]
  const resolvedCategorySlug = category?.slug ?? "traditional"
  const resolvedCategoryName = category?.name ?? "Traditional"

  React.useEffect(() => {
    if (!loaded || !existing) return
    setTitle(existing.title)
    setDescription(existing.description)
    setCategorySlug(existing.categorySlug)
    setPrice((existing.priceSantim / 100).toFixed(2))
    setOriginalPrice(
      existing.originalPriceSantim
        ? (existing.originalPriceSantim / 100).toFixed(2)
        : ""
    )
    setPrepMinutes(String(existing.prepMinutes))
    setCost((existing.costSantim / 100).toFixed(2))
    setServingSize(existing.servingSize)
    setDietaryTags(existing.dietaryTags)
    setAllergenNotes(existing.allergenInfo)
    setPrepNotes(existing.prepNotes)
    setStockLimit(
      existing.stockLimit === null ? "" : String(existing.stockLimit)
    )
    setAvailableFrom(existing.availableFrom)
    setAvailableUntil(existing.availableUntil)
    setAvailable(existing.isAvailable)
    setFeatured(existing.isFeatured)
    setImageUrl(existing.imageUrl)
    setImageName(existing.imageUrl ? "Current dish photo" : "")
  }, [loaded, existing])

  const priceEtb = Number(price) || 0
  const costEtb = Number(cost) || 0
  const commissionEtb = 5
  const profitEtb = Math.max(0, priceEtb - costEtb - commissionEtb)
  const margin = priceEtb > 0 ? Math.round((profitEtb / priceEtb) * 100) : 0
  const suggestedPrice =
    costEtb > 0 ? ((costEtb + commissionEtb) / 0.4).toFixed(2) : "—"
  const originalPriceEtb = Number(originalPrice) || 0

  const preview: CafeMenuItem = {
    id: existing?.id ?? "menu-item-preview",
    slug: title
      ? title
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
      : "new-menu-item",
    title: title || "Your dish name",
    description:
      description || "A delicious dish description helps customers choose.",
    categorySlug: resolvedCategorySlug,
    categoryName: resolvedCategoryName,
    cafeId: "cafe-mekdes",
    cafeSlug: "mekdes-cafe",
    cafeName: "Mekdes Cafe",
    campusLocation: "AAU · Sidist Kilo",
    priceSantim: Math.max(0, Math.round(priceEtb * 100)),
    originalPriceSantim:
      originalPriceEtb > priceEtb
        ? Math.round(originalPriceEtb * 100)
        : undefined,
    prepMinutes: Math.max(1, Number(prepMinutes) || 1),
    queueWaitMinutes: 4,
    rating: existing?.rating ?? 4.8,
    ratingCount: existing?.ratingCount ?? 12,
    ordersToday: existing?.ordersToday ?? 0,
    imageUrl,
    isFeatured: featured,
    isAvailable: available,
    dietaryTags,
    allergenInfo: [...allergenInfo, allergenNotes].filter(Boolean).join(", "),
    costSantim: Math.round(costEtb * 100),
    stockLimit: stockLimit ? Number(stockLimit) : null,
    servingSize,
    prepNotes,
    availableFrom,
    availableUntil,
  }

  function toggleValue(
    value: string,
    current: string[],
    update: (next: string[]) => void
  ) {
    update(
      current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value]
    )
  }

  function chooseImage(file: File | undefined) {
    setImageError("")
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setImageError("Choose an image file such as JPG, PNG, or WebP.")
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setImageError("Choose an image smaller than 8 MB.")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== "string") return
      const image = new Image()
      image.onload = () => {
        const scale = Math.min(1, 1400 / Math.max(image.width, image.height))
        const canvas = document.createElement("canvas")
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const context = canvas.getContext("2d")
        if (!context) {
          setImageError(
            "This browser could not prepare the image. Try another file."
          )
          return
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        setImageUrl(canvas.toDataURL("image/jpeg", 0.78))
        setImageName(file.name)
      }
      image.onerror = () =>
        setImageError("This image could not be opened. Try another file.")
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  function saveItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = {
      slug: preview.slug,
      title: title.trim(),
      description: description.trim(),
      categorySlug: resolvedCategorySlug,
      categoryName: resolvedCategoryName,
      priceSantim: Math.round(priceEtb * 100),
      originalPriceSantim:
        originalPriceEtb > priceEtb
          ? Math.round(originalPriceEtb * 100)
          : undefined,
      prepMinutes: Number(prepMinutes),
      queueWaitMinutes: 4,
      rating: existing?.rating ?? 4.8,
      ratingCount: existing?.ratingCount ?? 12,
      ordersToday: existing?.ordersToday ?? 0,
      imageUrl,
      isFeatured: featured,
      isAvailable: available,
      dietaryTags,
      allergenInfo: [...allergenInfo, allergenNotes.trim()]
        .filter(Boolean)
        .join(", "),
      costSantim: Math.round(costEtb * 100),
      stockLimit: stockLimit ? Number(stockLimit) : null,
      servingSize: servingSize.trim() || "1 portion",
      prepNotes: prepNotes.trim(),
      availableFrom,
      availableUntil,
    }
    if (existing) {
      setItems((current) =>
        current.map((item) =>
          item.id === existing.id ? { ...item, ...data } : item
        )
      )
    } else {
      setItems((current) => [makeCafeMenuItem(data), ...current])
    }
    setSaved(true)
    window.setTimeout(() => router.push("/cafe/menu"), 550)
  }

  return (
    <CafeWorkspace active="menu">
      <main className="mx-auto max-w-[1500px] px-4 pt-6 pb-12 sm:px-7 sm:pt-8 xl:px-10">
        <Link
          href="/cafe/menu"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" /> Back to
          menu
        </Link>
        <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="text-xs font-semibold tracking-[0.14em] text-primary">
              MENU STUDIO
            </div>
            <h1 className="mt-2 font-heading text-[34px] font-semibold tracking-[-0.045em]">
              {existing ? "Edit your dish" : "Create a menu item"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Build a complete, customer-ready listing and see the public card
              update as you work.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-info-soft px-3 py-2 text-xs font-medium text-info">
            <HugeiconsIcon icon={InformationCircleIcon} className="size-4" />
            Preview and save are stored in this browser
          </div>
        </div>

        <form
          onSubmit={saveItem}
          className="mt-6 grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_370px]"
        >
          <div className="space-y-4">
            <EditorSection
              number="01"
              title="The essentials"
              description="Start with the details customers look for first."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Dish name" required className="sm:col-span-2">
                  <input
                    required
                    minLength={2}
                    maxLength={70}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="e.g. Special Chechebsa with Honey & Egg"
                    className={fieldClass}
                  />
                  <span className="mt-1 block text-right text-[10px] text-muted-foreground">
                    {title.length}/70
                  </span>
                </FormField>
                <FormField label="Category" required>
                  <select
                    value={categorySlug}
                    onChange={(event) => setCategorySlug(event.target.value)}
                    className={fieldClass}
                  >
                    {CATEGORIES.filter((item) => item.slug !== "all").map(
                      (item) => (
                        <option key={item.slug} value={item.slug}>
                          {item.name}
                        </option>
                      )
                    )}
                  </select>
                </FormField>
                <FormField label="Serving size">
                  <input
                    value={servingSize}
                    onChange={(event) => setServingSize(event.target.value)}
                    placeholder="1 portion"
                    className={fieldClass}
                  />
                </FormField>
                <FormField
                  label="Description"
                  required
                  className="sm:col-span-2"
                >
                  <textarea
                    required
                    minLength={12}
                    maxLength={220}
                    rows={3}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe the flavors, ingredients, and what makes this dish special…"
                    className={cn(fieldClass, "h-auto resize-y py-3")}
                  />
                  <span className="mt-1 block text-right text-[10px] text-muted-foreground">
                    {description.length}/220
                  </span>
                </FormField>
              </div>
            </EditorSection>

            <EditorSection
              number="02"
              title="Dish photo"
              description="A clear image helps customers order with confidence."
            >
              <label className="group flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[var(--radius-inner)] border border-dashed border-border bg-wash/60 transition hover:border-primary/40 hover:bg-brand-soft/40">
                {imageUrl ? (
                  <div className="relative w-full">
                    <img
                      src={imageUrl}
                      alt="Dish preview"
                      className="h-56 w-full object-cover"
                    />
                    <span className="absolute right-3 bottom-3 rounded-full bg-card/90 px-3 py-1.5 text-xs font-semibold shadow-[var(--shadow-pop)]">
                      Change photo
                    </span>
                  </div>
                ) : (
                  <div className="px-5 py-10 text-center">
                    <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-card text-primary shadow-[var(--shadow-pop)]">
                      <HugeiconsIcon icon={Image01Icon} className="size-5" />
                    </span>
                    <span className="mt-3 block text-sm font-semibold">
                      Drop a dish photo here or browse
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      JPG, PNG, WebP · up to 8 MB, optimized for preview
                    </span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => chooseImage(event.target.files?.[0])}
                />
              </label>
              {imageName && (
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="truncate">{imageName}</span>
                  <button
                    type="button"
                    className="ml-3 text-destructive"
                    onClick={() => {
                      setImageUrl(undefined)
                      setImageName("")
                    }}
                  >
                    Remove photo
                  </button>
                </div>
              )}
              {imageError && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {imageError}
                </p>
              )}
            </EditorSection>

            <EditorSection
              number="03"
              title="Price and margin"
              description="See what remains after ingredients and the standard order commission."
            >
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <FormField label="Selling price (ETB)" required>
                  <input
                    required
                    min="1"
                    step="0.5"
                    type="number"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder="145.00"
                    className={fieldClass}
                  />
                </FormField>
                <FormField label="Compare-at price (ETB)">
                  <input
                    min="0"
                    step="0.5"
                    type="number"
                    value={originalPrice}
                    onChange={(event) => setOriginalPrice(event.target.value)}
                    placeholder="Optional"
                    className={fieldClass}
                  />
                  <span className="mt-1 block text-[10px] text-muted-foreground">
                    Shows a discount when higher than price.
                  </span>
                </FormField>
                <FormField label="Ingredient cost (ETB)">
                  <input
                    min="0"
                    step="0.5"
                    type="number"
                    value={cost}
                    onChange={(event) => setCost(event.target.value)}
                    placeholder="Optional"
                    className={fieldClass}
                  />
                </FormField>
                <FormField label="Prep time (minutes)" required>
                  <input
                    required
                    min="1"
                    max="180"
                    step="1"
                    type="number"
                    value={prepMinutes}
                    onChange={(event) => setPrepMinutes(event.target.value)}
                    className={fieldClass}
                  />
                </FormField>
              </div>
              <div className="mt-4 grid gap-3 rounded-[var(--radius-inner)] bg-wash p-4 sm:grid-cols-3">
                <ProfitCell
                  label="Estimated per-order profit"
                  value={`ETB ${profitEtb.toFixed(2)}`}
                />
                <ProfitCell label="Profit margin" value={`${margin}%`} />
                <ProfitCell
                  label="Suggested price · 60% margin"
                  value={`ETB ${suggestedPrice}`}
                />
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                Estimate uses ETB 5.00 commission per order. Final fees follow
                your cafe agreement.
              </p>
            </EditorSection>

            <EditorSection
              number="04"
              title="Dietary information"
              description="Help customers find dishes that fit their preferences."
            >
              <div className="flex flex-wrap gap-2">
                {DIETARY_TAGS.map((tag) => (
                  <TagToggle
                    key={tag}
                    selected={dietaryTags.includes(tag)}
                    onClick={() =>
                      toggleValue(tag, dietaryTags, setDietaryTags)
                    }
                  >
                    {tag}
                  </TagToggle>
                ))}
              </div>
              <div className="mt-5 text-xs font-semibold text-muted-foreground">
                CONTAINS / ALLERGENS
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALLERGENS.map((tag) => (
                  <TagToggle
                    key={tag}
                    selected={allergenInfo.includes(tag)}
                    onClick={() =>
                      toggleValue(tag, allergenInfo, setAllergenInfo)
                    }
                  >
                    {tag}
                  </TagToggle>
                ))}
              </div>
              <FormField
                label="Additional allergen or ingredient notes"
                className="mt-4"
              >
                <input
                  value={allergenNotes}
                  onChange={(event) => setAllergenNotes(event.target.value)}
                  placeholder="e.g. Prepared in a kitchen that handles peanuts"
                  className={fieldClass}
                />
              </FormField>
            </EditorSection>

            <EditorSection
              number="05"
              title="Availability and prep notes"
              description="Set when this item can be ordered and what the kitchen should know."
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Available from">
                  <input
                    type="time"
                    value={availableFrom}
                    onChange={(event) => setAvailableFrom(event.target.value)}
                    className={fieldClass}
                  />
                </FormField>
                <FormField label="Available until">
                  <input
                    type="time"
                    value={availableUntil}
                    onChange={(event) => setAvailableUntil(event.target.value)}
                    className={fieldClass}
                  />
                </FormField>
                <FormField label="Daily quantity limit">
                  <input
                    min="1"
                    type="number"
                    value={stockLimit}
                    onChange={(event) => setStockLimit(event.target.value)}
                    placeholder="No limit"
                    className={fieldClass}
                  />
                </FormField>
              </div>
              <FormField label="Kitchen preparation note" className="mt-4">
                <textarea
                  rows={2}
                  value={prepNotes}
                  onChange={(event) => setPrepNotes(event.target.value)}
                  placeholder="Internal note: spice level, plating, or packaging details"
                  className={cn(fieldClass, "h-auto resize-y py-3")}
                />
              </FormField>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <ToggleCard
                  selected={available}
                  onClick={() => setAvailable((value) => !value)}
                  title="Available for orders"
                  detail="Customers can add this item to their order."
                />
                <ToggleCard
                  selected={featured}
                  onClick={() => setFeatured((value) => !value)}
                  title="Feature this dish"
                  detail="Give it extra visibility in your cafe menu."
                />
              </div>
            </EditorSection>

            {saved && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm font-semibold text-success"
              >
                <HugeiconsIcon
                  icon={CheckmarkCircle02Icon}
                  className="size-4"
                />
                Saved. Returning to your menu…
              </div>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/cafe/menu")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="brand"
                disabled={!loaded || saved || Number(price) <= 0}
              >
                {existing
                  ? "Save dish changes"
                  : available
                    ? "Save and publish dish"
                    : "Save as unavailable"}
                <HugeiconsIcon icon={Tick02Icon} className="size-4" />
              </Button>
            </div>
          </div>

          <aside className="space-y-4 2xl:sticky 2xl:top-[88px]">
            <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] text-muted-foreground">
                    CUSTOMER VIEW
                  </div>
                  <h2 className="mt-1 font-heading text-lg font-semibold">
                    Live card preview
                  </h2>
                </div>
                <span className="rounded-full bg-success-soft px-2.5 py-1 text-[10px] font-semibold text-success">
                  Updates live
                </span>
              </div>
              <div className="mt-4">
                <FoodCard
                  item={preview}
                  managementAction={{
                    label: "Preview",
                    onClick: () => undefined,
                  }}
                />
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <HugeiconsIcon
                  icon={Clock01Icon}
                  className="size-3.5 shrink-0"
                />
                Pickup estimate includes {preview.prepMinutes} min prep plus the
                current sample queue.
              </div>
            </Card>
            <Card className="rounded-[var(--radius-card)] border-0 bg-gradient-to-br from-brand-soft to-card p-5 shadow-[var(--shadow-card)]">
              <div className="text-xs font-semibold tracking-[0.12em] text-primary">
                BEFORE YOU PUBLISH
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                <li>Use a clear name customers will recognize.</li>
                <li>Keep prep time realistic during lunch rush.</li>
                <li>Include allergens so guests can choose safely.</li>
                <li>Pause the item any time you run out.</li>
              </ul>
            </Card>
          </aside>
        </form>
      </main>
    </CafeWorkspace>
  )
}

const fieldClass =
  "mt-1.5 h-11 w-full rounded-2xl bg-wash px-4 text-sm text-foreground outline-none transition focus:bg-card focus:ring-4 focus:ring-primary/15"

function EditorSection({
  number,
  title,
  description,
  children,
}: {
  number: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card className="rounded-[var(--radius-card)] border-0 p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-soft font-mono text-xs font-semibold text-brand-soft-foreground">
          {number}
        </span>
        <div>
          <h2 className="font-heading text-lg font-semibold">{title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </Card>
  )
}

function FormField({
  label,
  required,
  className,
  children,
}: {
  label: string
  required?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <label
      className={cn(
        "block text-xs font-medium text-muted-foreground",
        className
      )}
    >
      {label}
      {required && <span className="ml-1 text-primary">*</span>}
      {children}
    </label>
  )
}

function TagToggle({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "rounded-full px-3.5 py-2 text-xs font-medium transition",
        selected
          ? "bg-ink-surface text-ink-foreground"
          : "bg-wash text-muted-foreground hover:bg-brand-soft hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

function ToggleCard({
  selected,
  onClick,
  title,
  detail,
}: {
  selected: boolean
  onClick: () => void
  title: string
  detail: string
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "rounded-[var(--radius-inner)] border p-4 text-left transition",
        selected
          ? "border-success/30 bg-success-soft/60"
          : "border-border bg-card hover:bg-wash"
      )}
    >
      <span className="flex items-center justify-between text-sm font-semibold">
        {title}
        <span
          className={cn(
            "size-4 rounded-full border",
            selected
              ? "border-success bg-success ring-2 ring-success/20"
              : "border-border bg-card"
          )}
        />
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">{detail}</span>
    </button>
  )
}

function ProfitCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
        {value}
      </div>
    </div>
  )
}
