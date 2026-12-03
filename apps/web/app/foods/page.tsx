import * as React from "react"
import type { Metadata } from "next"
import { FoodsCatalog } from "@/components/foods-catalog"

export const metadata: Metadata = {
  title: "Browse Foods — ontime.et",
  description:
    "Explore dishes across partnered university cafes. Filter by category, cafe, price, wait time, and verified student rating.",
}

export default function FoodsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="container-page py-20 text-center text-sm text-muted-foreground">
          Loading campus menu…
        </div>
      }
    >
      <FoodsCatalog />
    </React.Suspense>
  )
}
