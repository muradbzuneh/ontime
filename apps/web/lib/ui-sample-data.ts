export type CommissionMode = "CUSTOMER_PAYS" | "SPLIT" | "CAFE_ABSORBS"

export interface CategoryItem {
  slug: string
  name: string
  itemCount: number
  description: string
}

export interface CafeCardItem {
  id: string
  slug: string
  name: string
  campusLocation: string
  description: string
  isOpen: boolean
  activeOrders: number
  maxConcurrentOrders: number
  queueWaitMinutes: number
  rating: number
  ratingCount: number
  commissionMode: CommissionMode
  badge?: string
}

export interface FoodCardItem {
  id: string
  slug: string
  title: string
  description: string
  categorySlug: string
  categoryName: string
  cafeId: string
  cafeSlug: string
  cafeName: string
  campusLocation: string
  priceSantim: number
  originalPriceSantim?: number
  prepMinutes: number
  queueWaitMinutes: number
  rating: number
  ratingCount: number
  ordersToday: number
  imageUrl?: string
  isFeatured?: boolean
  tag?: string
}

export const CATEGORIES: CategoryItem[] = [
  {
    slug: "all",
    name: "All Dishes",
    itemCount: 12,
    description: "Every freshly prepared meal across partnered campus cafes.",
  },
  {
    slug: "breakfast",
    name: "Breakfast",
    itemCount: 3,
    description: "Chechebsa, firfir, scrambled eggs, and morning specials.",
  },
  {
    slug: "traditional",
    name: "Traditional",
    itemCount: 3,
    description: "Shiro, beyaynetu, tibs, and injera platters.",
  },
  {
    slug: "fast-food",
    name: "Fast Food",
    itemCount: 2,
    description: "Burgers, club sandwiches, wraps, and crispy fries.",
  },
  {
    slug: "hot-drinks",
    name: "Hot Drinks",
    itemCount: 2,
    description: "Macchiato, buna, spiced tea, and espresso.",
  },
  {
    slug: "pastries",
    name: "Pastries",
    itemCount: 2,
    description: "Fresh croissants, sambusa, and sweet snacks.",
  },
]

export const SAMPLE_CAFES: CafeCardItem[] = [
  {
    id: "cafe-lounge",
    slug: "student-lounge-cafe",
    name: "Student Lounge Cafe",
    campusLocation: "Main Campus · Gate 2",
    description: "Fast breakfast plates, espresso bar, and grilled sandwiches.",
    isOpen: true,
    activeOrders: 4,
    maxConcurrentOrders: 10,
    queueWaitMinutes: 6,
    rating: 4.8,
    ratingCount: 124,
    commissionMode: "CUSTOMER_PAYS",
    badge: "Fastest queue",
  },
  {
    id: "cafe-tech",
    slug: "engineering-terrace",
    name: "Engineering Terrace",
    campusLocation: "Tech Block · 2nd Floor",
    description: "Hearty traditional lunches, shiro pots, and fresh juices.",
    isOpen: true,
    activeOrders: 7,
    maxConcurrentOrders: 10,
    queueWaitMinutes: 11,
    rating: 4.7,
    ratingCount: 89,
    commissionMode: "SPLIT",
    badge: "50/50 split fee",
  },
  {
    id: "cafe-library",
    slug: "central-library-bistro",
    name: "Central Library Bistro",
    campusLocation: "Nelson Mandela Hall",
    description: "Study-friendly coffee, pastries, and zero-fee pickup meals.",
    isOpen: true,
    activeOrders: 3,
    maxConcurrentOrders: 8,
    queueWaitMinutes: 4,
    rating: 4.9,
    ratingCount: 156,
    commissionMode: "CAFE_ABSORBS",
    badge: "0 ETB fee",
  },
]

export const SAMPLE_FOODS: FoodCardItem[] = [
  {
    id: "food-chechebsa",
    slug: "special-chechebsa-student-lounge",
    title: "Special Chechebsa with Honey & Egg",
    description:
      "Crisp spiced flatbread tossed in berbere butter, topped with egg and honey.",
    categorySlug: "breakfast",
    categoryName: "Breakfast",
    cafeId: "cafe-lounge",
    cafeSlug: "student-lounge-cafe",
    cafeName: "Student Lounge Cafe",
    campusLocation: "Main Campus · Gate 2",
    priceSantim: 18500,
    originalPriceSantim: 21000,
    prepMinutes: 8,
    queueWaitMinutes: 4,
    rating: 4.9,
    ratingCount: 68,
    ordersToday: 42,
    imageUrl: "/food-items/firfir-be-enkulal.jpg",
    isFeatured: true,
    tag: "Campus favorite",
  },
  {
    id: "food-burger",
    slug: "double-campus-beef-burger",
    title: "Double Campus Beef Burger & Fries",
    description:
      "Two seared beef patties, melted cheddar, house sauce, and seasoned fries.",
    categorySlug: "fast-food",
    categoryName: "Fast Food",
    cafeId: "cafe-lounge",
    cafeSlug: "student-lounge-cafe",
    cafeName: "Student Lounge Cafe",
    campusLocation: "Main Campus · Gate 2",
    priceSantim: 32000,
    prepMinutes: 12,
    queueWaitMinutes: 6,
    rating: 4.7,
    ratingCount: 54,
    ordersToday: 31,
    imageUrl: "/food-items/pasta-be-siga.jpg",
  },
  {
    id: "food-beyaynetu",
    slug: "fasting-beyaynetu-platter",
    title: "Fasting Beyaynetu Royal Platter",
    description:
      "Six colorful lentil, chickpea, and greens stews over fresh teff injera.",
    categorySlug: "traditional",
    categoryName: "Traditional",
    cafeId: "cafe-tech",
    cafeSlug: "engineering-terrace",
    cafeName: "Engineering Terrace",
    campusLocation: "Tech Block · 2nd Floor",
    priceSantim: 21000,
    prepMinutes: 6,
    queueWaitMinutes: 8,
    rating: 4.8,
    ratingCount: 91,
    ordersToday: 57,
    imageUrl: "/food-items/beyaynetu-mahberawi.jpg",
    tag: "Fast prep",
  },
  {
    id: "food-macchiato",
    slug: "double-oat-macchiato",
    title: "Double Espresso Macchiato",
    description:
      "Rich Ethiopian Yirgacheffe double shot layered with velvety steamed milk.",
    categorySlug: "hot-drinks",
    categoryName: "Hot Drinks",
    cafeId: "cafe-library",
    cafeSlug: "central-library-bistro",
    cafeName: "Central Library Bistro",
    campusLocation: "Nelson Mandela Hall",
    priceSantim: 6500,
    prepMinutes: 3,
    queueWaitMinutes: 3,
    rating: 4.9,
    ratingCount: 112,
    ordersToday: 84,
    imageUrl: "/food-items/macchiato.jpg",
  },
  {
    id: "food-shiro",
    slug: "clay-pot-bozena-shiro",
    title: "Clay-Pot Bozena Shiro",
    description:
      "Slow-simmered spiced chickpea stew with diced beef and warm injera.",
    categorySlug: "traditional",
    categoryName: "Traditional",
    cafeId: "cafe-tech",
    cafeSlug: "engineering-terrace",
    cafeName: "Engineering Terrace",
    campusLocation: "Tech Block · 2nd Floor",
    priceSantim: 24000,
    prepMinutes: 10,
    queueWaitMinutes: 7,
    rating: 4.6,
    ratingCount: 39,
    ordersToday: 26,
    imageUrl: "/food-items/shiro-wot.jpg",
  },
  {
    id: "food-club",
    slug: "grilled-chicken-club-wrap",
    title: "Grilled Chicken Club Wrap",
    description:
      "Herb-marinated chicken, avocado, crispy lettuce, and garlic aioli.",
    categorySlug: "fast-food",
    categoryName: "Fast Food",
    cafeId: "cafe-library",
    cafeSlug: "central-library-bistro",
    cafeName: "Central Library Bistro",
    campusLocation: "Nelson Mandela Hall",
    priceSantim: 27500,
    originalPriceSantim: 31000,
    prepMinutes: 9,
    queueWaitMinutes: 4,
    rating: 4.8,
    ratingCount: 44,
    ordersToday: 29,
    imageUrl: "/food-items/pasta-atikilt-noodles.jpg",
  },
  {
    id: "food-firfir",
    slug: "quanta-firfir-special",
    title: "Quanta Firfir Special",
    description:
      "Savory spiced dried beef folded with injera strips and boiled egg.",
    categorySlug: "breakfast",
    categoryName: "Breakfast",
    cafeId: "cafe-tech",
    cafeSlug: "engineering-terrace",
    cafeName: "Engineering Terrace",
    campusLocation: "Tech Block · 2nd Floor",
    priceSantim: 26000,
    prepMinutes: 8,
    queueWaitMinutes: 6,
    rating: 4.7,
    ratingCount: 48,
    ordersToday: 33,
    imageUrl: "/food-items/quanta-firfir.jpg",
  },
  {
    id: "food-croissant",
    slug: "warm-butter-croissant-duo",
    title: "Warm Butter Croissant & Sambusa Duo",
    description:
      "Flaky bakery croissant paired with two spiced lentil sambusas.",
    categorySlug: "pastries",
    categoryName: "Pastries",
    cafeId: "cafe-library",
    cafeSlug: "central-library-bistro",
    cafeName: "Central Library Bistro",
    campusLocation: "Nelson Mandela Hall",
    priceSantim: 11000,
    prepMinutes: 4,
    queueWaitMinutes: 2,
    rating: 4.8,
    ratingCount: 37,
    ordersToday: 41,
    imageUrl: "/food-items/shiro-ena-pasta.jpg",
  },
  {
    id: "food-ful",
    slug: "spiced-fava-bean-ful-bowl",
    title: "Spiced Fava Bean Ful Bowl",
    description:
      "Slow-cooked fava beans with diced tomato, chili, feta, and crusty bread.",
    categorySlug: "breakfast",
    categoryName: "Breakfast",
    cafeId: "cafe-library",
    cafeSlug: "central-library-bistro",
    cafeName: "Central Library Bistro",
    campusLocation: "Nelson Mandela Hall",
    priceSantim: 14500,
    originalPriceSantim: 17000,
    prepMinutes: 6,
    queueWaitMinutes: 3,
    rating: 4.7,
    ratingCount: 52,
    ordersToday: 38,
    imageUrl: "/food-items/shiro-be-sinig.jpg",
  },
  {
    id: "food-tibs",
    slug: "sizzling-beef-tibs-injera",
    title: "Sizzling Beef Tibs with Rosemary",
    description:
      "Tender sautéed beef cubes with onions, jalapeño, and fresh rosemary.",
    categorySlug: "traditional",
    categoryName: "Traditional",
    cafeId: "cafe-lounge",
    cafeSlug: "student-lounge-cafe",
    cafeName: "Student Lounge Cafe",
    campusLocation: "Main Campus · Gate 2",
    priceSantim: 34000,
    prepMinutes: 14,
    queueWaitMinutes: 6,
    rating: 4.9,
    ratingCount: 63,
    ordersToday: 35,
    imageUrl: "/food-items/tibs-firfir.jpg",
  },
  {
    id: "food-spiced-tea",
    slug: "ethiopian-spiced-chai-pot",
    title: "Ethiopian Spiced Tea (Shai)",
    description:
      "Fragrant black tea brewed with cinnamon stick, cloves, and cardamom.",
    categorySlug: "hot-drinks",
    categoryName: "Hot Drinks",
    cafeId: "cafe-lounge",
    cafeSlug: "student-lounge-cafe",
    cafeName: "Student Lounge Cafe",
    campusLocation: "Main Campus · Gate 2",
    priceSantim: 4500,
    prepMinutes: 2,
    queueWaitMinutes: 3,
    rating: 4.6,
    ratingCount: 28,
    ordersToday: 62,
    imageUrl: "/food-items/buna-coffee.jpg",
  },
  {
    id: "food-sambusa-box",
    slug: "crispy-lentil-sambusa-4pack",
    title: "Crispy Lentil Sambusa (4 pcs)",
    description:
      "Golden fried pastry triangles stuffed with spiced red lentils and herbs.",
    categorySlug: "pastries",
    categoryName: "Pastries",
    cafeId: "cafe-tech",
    cafeSlug: "engineering-terrace",
    cafeName: "Engineering Terrace",
    campusLocation: "Tech Block · 2nd Floor",
    priceSantim: 9500,
    prepMinutes: 5,
    queueWaitMinutes: 4,
    rating: 4.5,
    ratingCount: 41,
    ordersToday: 49,
    imageUrl: "/food-items/quanta-firfir.jpg",
  },
]

export function getCustomerCommissionSantim(mode: CommissionMode): number {
  switch (mode) {
    case "CUSTOMER_PAYS":
      return 500
    case "SPLIT":
      return 250
    case "CAFE_ABSORBS":
      return 0
  }
}
