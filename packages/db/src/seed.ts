import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";
import { closeDatabase, createDbClient } from "./client.js";
import {
  cafeBankAccounts,
  cafes,
  campuses,
  categories,
  customerProfiles,
  menuItems,
  users,
} from "./schema/index.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({
  path: path.resolve(currentDir, "../../apps/api/.env"),
  quiet: true,
});

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://ontime:ontime_dev_password@localhost:5433/ontime";

const SEED_CATEGORIES = [
  {
    name: "Breakfast",
    slug: "breakfast",
    description: "Morning favorites like Chechebsa, Ful, and Scrambled Eggs.",
    iconName: "sunrise",
    sortOrder: 1,
  },
  {
    name: "Traditional",
    slug: "traditional",
    description: "Ethiopian dishes including Shiro, Beyaynet, and Tibs.",
    iconName: "utensils",
    sortOrder: 2,
  },
  {
    name: "Sandwiches & Burgers",
    slug: "sandwiches-burgers",
    description: "Quick wraps, club sandwiches, and burgers between classes.",
    iconName: "burger",
    sortOrder: 3,
  },
  {
    name: "Hot Drinks",
    slug: "hot-drinks",
    description: "Buna, Macchiato, Spiced Tea, and Milk.",
    iconName: "coffee",
    sortOrder: 4,
  },
  {
    name: "Cold Drinks",
    slug: "cold-drinks",
    description: "Fresh juices, bottled water, and soft drinks.",
    iconName: "cup",
    sortOrder: 5,
  },
] as const;

async function main(): Promise<void> {
  const { db, queryClient } = createDbClient(DATABASE_URL, { max: 2 });

  try {
    // 1. Seed initial campus (AASTU)
    const [existingCampus] = await db
      .select()
      .from(campuses)
      .where(eq(campuses.shortCode, "AASTU"))
      .limit(1);

    const campus =
      existingCampus ??
      (
        await db
          .insert(campuses)
          .values({
            name: "Addis Ababa Science & Technology University",
            shortCode: "AASTU",
            city: "Addis Ababa",
            isActive: true,
          })
          .returning()
      )[0]!;

    // 2. Seed DB-managed food categories
    for (const cat of SEED_CATEGORIES) {
      await db
        .insert(categories)
        .values({
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          iconName: cat.iconName,
          sortOrder: cat.sortOrder,
          isActive: true,
        })
        .onConflictDoNothing({ target: categories.slug });
    }

    const allCategories = await db.select().from(categories);
    const breakfastCat =
      allCategories.find((c) => c.slug === "breakfast") ?? allCategories[0]!;
    const traditionalCat =
      allCategories.find((c) => c.slug === "traditional") ?? allCategories[0]!;
    const hotDrinksCat =
      allCategories.find((c) => c.slug === "hot-drinks") ?? allCategories[0]!;

    // 3. Seed sample cafes
    const [existingSelam] = await db
      .select()
      .from(cafes)
      .where(eq(cafes.slug, "selam-cafe"))
      .limit(1);

    const selamCafe =
      existingSelam ??
      (
        await db
          .insert(cafes)
          .values({
            campusId: campus.id,
            name: "Selam Campus Cafe",
            slug: "selam-cafe",
            description: "Fresh breakfast, shiro, and macchiato near Block 12.",
            locationOnCampus: "Block 12 Ground Floor",
            phoneNumber: "+251911223344",
            openingTime: "07:00",
            closingTime: "20:00",
            isAcceptingOrders: true,
            setupCompleted: true,
            maxConcurrentOrders: 3,
            almostReadyLeadMinutes: 5,
            commissionMode: "CUSTOMER_PAYS",
          })
          .returning()
      )[0]!;

    const [existingTena] = await db
      .select()
      .from(cafes)
      .where(eq(cafes.slug, "tena-cafe"))
      .limit(1);

    const tenaCafe =
      existingTena ??
      (
        await db
          .insert(cafes)
          .values({
            campusId: campus.id,
            name: "Tena Student Lounge",
            slug: "tena-cafe",
            description: "Fast wraps, ful, and fresh juices by the library.",
            locationOnCampus: "Central Library Annex",
            phoneNumber: "+251922334455",
            openingTime: "07:30",
            closingTime: "19:30",
            isAcceptingOrders: true,
            setupCompleted: true,
            maxConcurrentOrders: 4,
            almostReadyLeadMinutes: 5,
            commissionMode: "SPLIT",
          })
          .returning()
      )[0]!;

    // 4. Seed bank accounts for cafes if empty
    const selamBanks = await db
      .select()
      .from(cafeBankAccounts)
      .where(eq(cafeBankAccounts.cafeId, selamCafe.id));

    if (selamBanks.length === 0) {
      await db.insert(cafeBankAccounts).values([
        {
          cafeId: selamCafe.id,
          providerName: "CBE",
          accountHolderName: "Selam Campus Cafe",
          accountNumberOrPhone: "1000123456789",
          instructions: "Include your 6-char pickup code in the payment note.",
          isActive: true,
          displayOrder: 0,
        },
        {
          cafeId: selamCafe.id,
          providerName: "Telebirr",
          accountHolderName: "Selam Campus Cafe",
          accountNumberOrPhone: "0911223344",
          instructions: null,
          isActive: true,
          displayOrder: 1,
        },
      ]);
    }

    const tenaBanks = await db
      .select()
      .from(cafeBankAccounts)
      .where(eq(cafeBankAccounts.cafeId, tenaCafe.id));

    if (tenaBanks.length === 0) {
      await db.insert(cafeBankAccounts).values({
        cafeId: tenaCafe.id,
        providerName: "CBE",
        accountHolderName: "Tena Student Lounge",
        accountNumberOrPhone: "1000987654321",
        isActive: true,
        displayOrder: 0,
      });
    }

    // 5. Seed initial menu items if empty
    const selamMenu = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.cafeId, selamCafe.id));

    if (selamMenu.length === 0) {
      await db.insert(menuItems).values([
        {
          cafeId: selamCafe.id,
          categoryId: breakfastCat.id,
          name: "Special Chechebsa",
          description: "Warm kitta tossed in spiced berbere butter with honey.",
          priceSantim: 14000,
          estimatedPrepMinutes: 12,
          isAvailable: true,
        },
        {
          cafeId: selamCafe.id,
          categoryId: traditionalCat.id,
          name: "Shiro Tegamino",
          description: "Clay-pot roasted chickpea stew served with fresh injera.",
          priceSantim: 12500,
          estimatedPrepMinutes: 15,
          isAvailable: true,
        },
        {
          cafeId: selamCafe.id,
          categoryId: hotDrinksCat.id,
          name: "Macchiato",
          description: "Double-shot Ethiopian espresso with steamed milk.",
          priceSantim: 4500,
          estimatedPrepMinutes: 4,
          isAvailable: true,
        },
      ]);
    }

    const tenaMenu = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.cafeId, tenaCafe.id));

    if (tenaMenu.length === 0) {
      await db.insert(menuItems).values({
        cafeId: tenaCafe.id,
        categoryId: breakfastCat.id,
        name: "Special Ful",
        description: "Mashed fava beans topped with egg, chili, and yogurt.",
        priceSantim: 11000,
        estimatedPrepMinutes: 10,
        isAvailable: true,
      });
    }

    // 6. Seed a sample student customer (for test orders/reviews)
    const sampleCustomerId = "usr_seed_customer_1";
    await db
      .insert(users)
      .values({
        id: sampleCustomerId,
        name: "Abebe Kebede",
        email: "abebe.student@aastu.edu.et",
        emailVerified: true,
        role: "CUSTOMER",
        onboardingCompleted: true,
        isActive: true,
      })
      .onConflictDoNothing({ target: users.email });

    await db
      .insert(customerProfiles)
      .values({
        userId: sampleCustomerId,
        userType: "STUDENT",
        phoneNumber: "+251911000111",
        campusId: campus.id,
        department: "Software Engineering",
        universityIdNumber: "ETS0123/14",
        referralSource: "CAMPUS_POSTER",
      })
      .onConflictDoNothing({ target: customerProfiles.userId });

    // 7. Assign unassigned CAFE_ADMIN accounts (like ubeyid@gmail.com) to Selam Cafe if cafeId is null
    const [ubeyidUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "ubeyid@gmail.com"))
      .limit(1);

    if (ubeyidUser && ubeyidUser.role === "CAFE_ADMIN" && !ubeyidUser.cafeId) {
      await db
        .update(users)
        .set({ cafeId: selamCafe.id, updatedAt: new Date() })
        .where(eq(users.id, ubeyidUser.id));
    }

    console.log("Seed completed successfully:", {
      campus: campus.shortCode,
      cafes: [selamCafe.slug, tenaCafe.slug],
      categories: allCategories.length,
      ubeyidAssignedCafeId: ubeyidUser
        ? (ubeyidUser.cafeId ?? selamCafe.id)
        : null,
    });
  } finally {
    await closeDatabase(queryClient);
  }
}

main().catch((error: unknown) => {
  console.error("Database seed failed:", error);
  process.exit(1);
});
