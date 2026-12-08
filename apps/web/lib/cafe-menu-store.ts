"use client"

import * as React from "react"
import type { FoodCardItem } from "@/lib/ui-sample-data"
import { SAMPLE_FOODS } from "@/lib/ui-sample-data"

export type CafeMenuItem = FoodCardItem & {
  isAvailable: boolean
  dietaryTags: string[]
  allergenInfo: string
  costSantim: number
  stockLimit: number | null
  isFeatured: boolean
  servingSize: string
  prepNotes: string
  availableFrom: string
  availableUntil: string
}

const STORAGE_KEY = "ontime.cafe-menu.v1"

export const INITIAL_CAFE_MENU: CafeMenuItem[] = SAMPLE_FOODS.slice(0, 8).map(
  (food, index) => ({
    ...food,
    cafeId: "cafe-mekdes",
    cafeSlug: "mekdes-cafe",
    cafeName: "Mekdes Cafe",
    campusLocation: "AAU · Sidist Kilo",
    isAvailable: index !== 4,
    dietaryTags: index === 1 || index === 2 ? ["Vegetarian", "Fasting"] : [],
    allergenInfo: "",
    costSantim: Math.round(food.priceSantim * 0.58),
    stockLimit: null,
    isFeatured: food.isFeatured ?? index === 0,
    servingSize: "1 portion",
    prepNotes: "",
    availableFrom: "08:00",
    availableUntil: "20:00",
  })
)

function isCafeMenuItem(value: unknown): value is CafeMenuItem {
  if (typeof value !== "object" || value === null) return false
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "priceSantim" in value &&
    typeof value.priceSantim === "number" &&
    "categorySlug" in value &&
    typeof value.categorySlug === "string" &&
    "categoryName" in value &&
    typeof value.categoryName === "string" &&
    "prepMinutes" in value &&
    typeof value.prepMinutes === "number" &&
    "isAvailable" in value &&
    typeof value.isAvailable === "boolean" &&
    "dietaryTags" in value &&
    Array.isArray(value.dietaryTags)
  )
}

function readMenu(): CafeMenuItem[] {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "null"
    )
    return Array.isArray(stored) && stored.every(isCafeMenuItem)
      ? stored
      : INITIAL_CAFE_MENU
  } catch {
    return INITIAL_CAFE_MENU
  }
}

export function useCafeMenuItems() {
  const [items, setItems] = React.useState(INITIAL_CAFE_MENU)
  const [loaded, setLoaded] = React.useState(false)

  React.useEffect(() => {
    setItems(readMenu())
    setLoaded(true)
  }, [])

  React.useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Keep the menu usable in memory if browser storage is full or disabled.
    }
  }, [items, loaded])

  return { items, setItems, loaded }
}

export function makeCafeMenuItem(
  item: Omit<
    CafeMenuItem,
    "id" | "cafeId" | "cafeSlug" | "cafeName" | "campusLocation"
  >
): CafeMenuItem {
  return {
    ...item,
    id: `cafe-food-${Date.now()}`,
    cafeId: "cafe-mekdes",
    cafeSlug: "mekdes-cafe",
    cafeName: "Mekdes Cafe",
    campusLocation: "AAU · Sidist Kilo",
  }
}

export function isCafeMenuItemAvailable(item: CafeMenuItem, time: string) {
  return (
    item.isAvailable &&
    time >= item.availableFrom &&
    time <= item.availableUntil
  )
}

export function formatEtb(santim: number) {
  return (santim / 100).toFixed(2)
}

export type MenuCardItem = FoodCardItem &
  Pick<CafeMenuItem, "isAvailable" | "dietaryTags">
