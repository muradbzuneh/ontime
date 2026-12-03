import type { FoodCardItem } from "@/lib/ui-sample-data"

export type SpiceLevel = "None" | "Mild" | "Medium" | "Hot"

export interface FoodReview {
  id: string
  author: string
  role: "Student" | "Teacher" | "Staff"
  rating: number
  timeAgo: string
  body: string
  tags: string[]
}

export interface ServingProfile {
  ingredients: string[]
  allergens: string[]
  spiceLevel: SpiceLevel
  portion: string
  packaging: string
  highlights: string[]
}

export interface FoodDetailData extends ServingProfile {
  reviews: FoodReview[]
}

const SERVING_PROFILES: Record<string, ServingProfile> = {
  breakfast: {
    ingredients: [
      "Spiced flatbread or injera",
      "Berbere butter (niter kibbeh)",
      "Farm egg or fava beans",
      "Honey, chili, and fresh herbs",
    ],
    allergens: ["Gluten", "Egg", "Milk"],
    spiceLevel: "Mild",
    portion: "Serves 1 · ~420 g",
    packaging: "Insulated paper bowl + cutlery",
    highlights: [
      "Cooked to order so it reaches you warm",
      "Served with a side of extra injera on request",
      "Pairs well with Ethiopian spiced tea",
    ],
  },
  traditional: {
    ingredients: [
      "Fresh teff injera",
      "Slow-simmered chickpea or lentil stew",
      "Berbere and cardamom spice blend",
      "Clarified butter (niter kibbeh)",
    ],
    allergens: ["Gluten", "Milk"],
    spiceLevel: "Medium",
    portion: "Serves 1–2 · ~560 g",
    packaging: "Lidded clay-style bowl + injera sleeve",
    highlights: [
      "Simmered in small batches through the lunch rush",
      "Extra injera and mitmita packed separately",
      "Vegetarian and fasting options available at the cafe",
    ],
  },
  "fast-food": {
    ingredients: [
      "Grilled chicken or beef",
      "House sauce and pickles",
      "Crisp lettuce and tomato",
      "Toasted bun or warm wrap",
    ],
    allergens: ["Gluten", "Egg", "Milk", "Sesame"],
    spiceLevel: "Mild",
    portion: "Serves 1 · ~480 g",
    packaging: "Vented takeaway box + fries sleeve",
    highlights: [
      "Grilled fresh when your order hits the kitchen",
      "Seasoned fries packed separately to stay crisp",
      "Sauces served on the side so nothing goes soggy",
    ],
  },
  "hot-drinks": {
    ingredients: [
      "Ethiopian Yirgacheffe coffee beans",
      "Steamed whole milk",
      "Filtered water",
    ],
    allergens: ["Milk"],
    spiceLevel: "None",
    portion: "250 ml · double shot",
    packaging: "Double-wall cup + heat sleeve",
    highlights: [
      "Pulled fresh from a single-origin Yirgacheffe roast",
      "Oat or soy milk available on request",
      "Lid sealed for a spill-free walk to class",
    ],
  },
  pastries: {
    ingredients: [
      "Wheat flour and butter",
      "Spiced red lentils or sweet filling",
      "Sesame and nigella seeds",
    ],
    allergens: ["Gluten", "Milk", "Sesame"],
    spiceLevel: "Mild",
    portion: "4 pieces · ~280 g",
    packaging: "Kraft pastry box + napkin",
    highlights: [
      "Baked fresh each morning before opening",
      "Boxed so it travels well between classes",
      "Ask the counter for a honey dip on the side",
    ],
  },
}

const DEFAULT_PROFILE: ServingProfile = {
  ingredients: [
    "Fresh campus ingredients",
    "House spice blend",
    "Seasonal vegetables and herbs",
  ],
  allergens: ["Gluten"],
  spiceLevel: "Mild",
  portion: "Serves 1",
  packaging: "Takeaway box + cutlery",
  highlights: [
    "Prepared to order in the campus kitchen",
    "Packed for a clean, spill-free pickup",
    "Ask the cafe about substitutions",
  ],
}

const REVIEW_POOL: FoodReview[] = [
  {
    id: "review-1",
    author: "Hanna T.",
    role: "Student",
    rating: 5,
    timeAgo: "2 days ago",
    body: "Ordered between back-to-back lectures and it was waiting right on time. Still hot, and the portion was bigger than I expected for the price.",
    tags: ["On time", "Generous portion"],
  },
  {
    id: "review-2",
    author: "Dawit M.",
    role: "Student",
    rating: 4,
    timeAgo: "5 days ago",
    body: "Really good flavour and the queue estimate was accurate. I would add a little more spice next time, but that is personal taste.",
    tags: ["Accurate ETA"],
  },
  {
    id: "review-3",
    author: "Bethel A.",
    role: "Teacher",
    rating: 5,
    timeAgo: "1 week ago",
    body: "My go-to lunch on campus now. Paying straight to the cafe is simple and the pickup code made the handoff quick.",
    tags: ["Easy pickup", "Would reorder"],
  },
  {
    id: "review-4",
    author: "Yonas G.",
    role: "Student",
    rating: 4,
    timeAgo: "1 week ago",
    body: "Tasty and filling. It arrived well packed and nothing leaked on the walk back to the library.",
    tags: ["Well packed"],
  },
  {
    id: "review-5",
    author: "Selam W.",
    role: "Student",
    rating: 5,
    timeAgo: "2 weeks ago",
    body: "Fresh, warm, and exactly as described. The cafe was busy but ontime kept the estimate honest the whole way.",
    tags: ["Fresh", "On time"],
  },
  {
    id: "review-6",
    author: "Abel K.",
    role: "Staff",
    rating: 4,
    timeAgo: "2 weeks ago",
    body: "Good value for a campus lunch. I like that I can see the kitchen queue before deciding whether to order.",
    tags: ["Good value"],
  },
]

function hashSeed(input: string): number {
  let hash = 2166136261
  for (let index = 0; index < input.length; index += 1) {
    hash = Math.imul(hash ^ input.charCodeAt(index), 16777619)
  }
  return hash >>> 0
}

export function getFoodDetail(item: FoodCardItem): FoodDetailData {
  const profile = SERVING_PROFILES[item.categorySlug] ?? DEFAULT_PROFILE
  const offset = hashSeed(item.id) % REVIEW_POOL.length

  const reviews = [0, 1, 2].map(
    (step) => REVIEW_POOL[(offset + step) % REVIEW_POOL.length]!
  )

  return { ...profile, reviews }
}

/** Review score distribution used by the detail page summary bars. */
export function getRatingBreakdown(item: FoodCardItem) {
  const seed = hashSeed(item.id)
  const five = 58 + (seed % 18)
  const four = 14 + ((seed >> 3) % 10)
  const three = 5 + ((seed >> 6) % 6)
  const two = 2 + ((seed >> 9) % 4)
  const one = Math.max(1, 100 - five - four - three - two)
  return [five, four, three, two, one]
}
