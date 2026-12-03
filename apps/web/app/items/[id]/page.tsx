import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { FoodDetail } from "@/components/food-detail"
import { SAMPLE_FOODS } from "@/lib/ui-sample-data"

interface ItemPageProps {
  params: Promise<{ id: string }>
}

function findFood(id: string) {
  return SAMPLE_FOODS.find((item) => item.id === id)
}

export function generateStaticParams() {
  return SAMPLE_FOODS.map((food) => ({ id: food.id }))
}

export async function generateMetadata({
  params,
}: ItemPageProps): Promise<Metadata> {
  const { id } = await params
  const food = findFood(id)

  if (!food) {
    return { title: "Dish not found — ontime.et" }
  }

  const totalEta = food.prepMinutes + food.queueWaitMinutes

  return {
    title: `${food.title} — ${food.cafeName} | ontime.et`,
    description: `${food.description} Order from ${food.cafeName} at ${food.campusLocation}. Estimated pickup in about ${totalEta} minutes.`,
    openGraph: {
      title: food.title,
      description: food.description,
      type: "website",
      images: food.imageUrl
        ? [{ url: food.imageUrl, alt: food.title }]
        : undefined,
    },
  }
}

export default async function ItemPage({ params }: ItemPageProps) {
  const { id } = await params
  const food = findFood(id)

  if (!food) {
    notFound()
  }

  return <FoodDetail food={food} />
}
