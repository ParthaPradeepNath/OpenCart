import { sql } from "drizzle-orm";

import { auth } from "./auth";
import { db, pool } from "./db/client";
import {
  categories,
  contentPages,
  customers,
  dailyMetrics,
  discounts,
  invoices,
  orderEvents,
  orderItems,
  orders,
  products,
  transactions,
  user,
} from "./db/schema";
import { env } from "./env";
import { productImage } from "./media";

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261220);
const pick = <T>(list: readonly T[]): T =>
  list[Math.floor(rand() * list.length)] as T;
const between = (min: number, max: number) =>
  Math.floor(rand() * (max - min + 1)) + min;

const DAYS = 120;

const CATEGORIES = [
  { name: "Audio", slug: "audio" },
  { name: "Wearables", slug: "wearables" },
  { name: "Phones & Tablets", slug: "phones-tablets" },
  { name: "Computing", slug: "computing" },
  { name: "Gaming", slug: "gaming" },
  { name: "Home & Living", slug: "home-living" },
];

const PRODUCT_NAMES: Record<string, string[]> = {
  Audio: [
    "Hybrid Active Noise Cancelling Headphones",
    "Studio Reference Over-Ear Monitors",
    "True Wireless Earbuds Pro",
    "Portable Bluetooth Speaker Mini",
    "USB-C Desk Microphone",
    "Hi-Res Audio DAC",
    "Bone Conduction Sport Headset",
    "Bookshelf Speakers (Pair)",
  ],
  Wearables: [
    "Titanium Smartwatch Series 9",
    "Fitness Tracker Band 4",
    "Sleep Tracking Ring",
    "GPS Running Watch",
    "Smart Glasses Lite",
    "Heart Rate Chest Strap",
  ],
  "Phones & Tablets": [
    "Samsung Galaxy S25 Ultra",
    "Tablet Air 11-inch",
    "MagSafe Wireless Charger",
    "Foldable Phone Case",
    "USB-C Fast Charger 65W",
    "Stylus Pen Pro",
  ],
  Computing: [
    "14-inch Ultrabook 32GB",
    "Mechanical Keyboard TKL",
    "4K Monitor 27-inch",
    "USB-C Docking Station",
    "Ergonomic Vertical Mouse",
    "Portable SSD 2TB",
    "Webcam 1080p Pro",
    "Laptop Stand Aluminium",
  ],
  Gaming: [
    "Xbox Wireless Gaming Controller",
    "PlayStation DualSense Edge",
    "Gaming Headset 7.1",
    "Mechanical Gaming Mouse",
    "Console Charging Dock",
    "Streaming Capture Card",
  ],
  "Home & Living": [
    "Ceramic Pour-Over Coffee Set",
    "Linen Bedding Bundle",
    "Smart Desk Lamp",
    "Cast Iron Skillet 12-inch",
    "Air Purifier Compact",
    "Walnut Monitor Riser",
  ],
};

const FIRST_NAMES = [
  "Amara",
  "Liam",
  "Sofia",
  "Noah",
  "Priya",
  "Mateo",
  "Chloe",
  "Ethan",
  "Zara",
  "Lucas",
  "Isla",
  "Kai",
  "Nora",
  "Omar",
  "Elena",
  "Theo",
  "Maya",
  "Arjun",
  "Freya",
  "Diego",
  "Hana",
  "Levi",
  "Ivy",
  "Ravi",
  "Clara",
  "Jonas",
  "Anika",
  "Milo",
  "Layla",
  "Owen",
  "Sana",
  "Felix",
  "Georgia",
  "Idris",
  "Talia",
  "Marcus",
  "Nadia",
  "Silas",
  "Leah",
  "Yusuf",
];

const LAST_NAMES = [
  "Okafor",
  "Bennett",
  "Marchetti",
  "Whitfield",
  "Raman",
  "Alvarez",
  "Dubois",
  "Carter",
  "Haddad",
  "Silva",
  "Novak",
  "Tanaka",
  "Fischer",
  "Nakamura",
  "Oyelaran",
  "Lindqvist",
  "Bhatt",
  "Moreau",
  "Rivera",
  "Kowalski",
  "Adeyemi",
  "Sato",
  "Ibrahim",
  "Larsen",
];

const CITIES: {
  city: string;
  region: string;
  country: string;
  postal: string;
}[] = [
  { city: "Austin", region: "TX", country: "US", postal: "78701" },
  { city: "Brooklyn", region: "NY", country: "US", postal: "11201" },
  { city: "Chicago", region: "IL", country: "US", postal: "60601" },
  { city: "Portland", region: "OR", country: "US", postal: "97205" },
  { city: "Bengaluru", region: "KA", country: "IN", postal: "560001" },
  { city: "Lisbon", region: "LX", country: "PT", postal: "1100-148" },
  { city: "Toronto", region: "ON", country: "CA", postal: "M5V 2T6" },
  { city: "Berlin", region: "BE", country: "DE", postal: "10115" },
];

const CHANNELS = [
  "online_store",
  "online_store",
  "online_store",
  "marketplace",
  "instagram",
  "manual",
] as const;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function dayOffset(daysAgo: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  date.setUTCHours(between(6, 22), between(0, 59), between(0, 59), 0);
  return date;
}

async function ensureAdminUser() {
  const existing = await db
    .select()
    .from(user)
    .where(sql`${user.email} = ${env.SEED_ADMIN_EMAIL}`)
    .limit(1);
  if (existing.length === 0) {
    await auth.api.signUpEmail({
      body: {
        name: "Partha Pradeep",
        email: env.SEED_ADMIN_EMAIL,
        password: env.SEED_ADMIN_PASSWORD,
      },
    });
  }
  await db
    .update(user)
    .set({ role: "owner" })
    .where(sql`${user.email} = ${env.SEED_ADMIN_EMAIL}`);
}

async function ensureBuyerUser() {
  const existing = await db
    .select()
    .from(user)
    .where(sql`${user.email} = ${env.SEED_BUYER_EMAIL}`)
    .limit(1);
  if (existing.length === 0) {
    await auth.api.signUpEmail({
      body: {
        name: "Asha Menon",
        email: env.SEED_BUYER_EMAIL,
        password: env.SEED_BUYER_PASSWORD,
        role: "buyer",
      },
    });
  }
  await db
    .update(user)
    .set({ role: "customer" })
    .where(sql`${user.email} = ${env.SEED_BUYER_EMAIL}`);
}

async function seed() {
  console.log("Seeding OpenCart admin data…");

  await db.execute(sql`truncate table
    ${orderEvents}, ${orderItems}, ${transactions}, ${invoices}, ${orders},
    ${products}, ${categories}, ${customers}, ${dailyMetrics}, ${discounts}, ${contentPages}
    restart identity cascade`);

  await ensureAdminUser();

  const categoryRows = await db
    .insert(categories)
    .values(CATEGORIES.map((c) => ({ name: c.name, slug: c.slug })))
    .returning();
  const categoryByName = new Map(categoryRows.map((c) => [c.name, c]));

  const productValues = CATEGORIES.flatMap((category) => {
    const names = PRODUCT_NAMES[category.name] ?? [];
    return names.map((name, index) => {
      const price = between(19, 1299) * 100 + 99;
      const cost = Math.round(price * (0.42 + rand() * 0.2));
      const slug = slugify(name);
      return {
        sku: `${category.slug.slice(0, 2).toUpperCase()}-${String(83000 + index + between(0, 400)).padStart(5, "0")}-${between(10, 99)}`,
        name,
        slug,
        description: `${name} from the ${category.name} collection. Ships in 2 business days with a 30-day return window.`,
        categoryId: categoryByName.get(category.name)?.id ?? null,
        priceCents: price,
        compareAtCents: rand() > 0.7 ? Math.round(price * 1.18) : null,
        costCents: cost,
        stock: between(0, 420),
        lowStockThreshold: 12,
        weightGrams: between(180, 4200),
        status: (rand() > 0.12 ? "active" : "draft") as "active" | "draft",
        imageUrl: productImage(slug),
        tags: [category.name.toLowerCase().split(" ")[0] ?? "general"],
        rating: Number((3.6 + rand() * 1.4).toFixed(1)),
      };
    });
  });

  const productRows = await db
    .insert(products)
    .values(productValues)
    .returning();
  const buyable = productRows.filter((p) => p.status === "active");

  const customerValues = Array.from({ length: 160 }, () => {
    const first = pick(FIRST_NAMES);
    const last = pick(LAST_NAMES);
    const roll = rand();
    const segment =
      roll > 0.86 ? "wholesaler" : roll > 0.62 ? "distributor" : "retailer";
    const handle = `${first}.${last}${between(10, 999)}`.toLowerCase();
    return {
      name: `${first} ${last}`,
      email: `${handle}@${pick(["gmail.com", "outlook.com", "proton.me", "hey.com"])}`,
      phone: `+1 ${between(200, 989)} ${between(100, 999)} ${between(1000, 9999)}`,
      segment: segment as "retailer" | "distributor" | "wholesaler",
      tags: (rand() > 0.75 ? ["vip"] : []) as string[],
      emailOptIn: rand() > 0.2,
      createdAt: dayOffset(between(20, 400)),
    };
  });
  const customerRows = await db
    .insert(customers)
    .values(customerValues)
    .returning();

  let orderCounter = 10480;
  const orderValues: (typeof orders.$inferInsert)[] = [];
  const orderCosts: number[] = [];
  const itemsByOrder: {
    index: number;
    items: (typeof orderItems.$inferInsert)[];
  }[] = [];

  for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo -= 1) {
    const trend = 1 + ((DAYS - daysAgo) / DAYS) * 0.55;
    const weekendBoost = [0, 6].includes(
      new Date(dayOffset(daysAgo)).getUTCDay()
    )
      ? 1.25
      : 1;
    const count = Math.max(1, Math.round(between(4, 9) * trend * weekendBoost));

    for (let n = 0; n < count; n += 1) {
      const customer = pick(customerRows);
      const createdAt = dayOffset(daysAgo);
      const statusRoll = rand();
      let status: typeof orders.$inferInsert.status;
      let paymentStatus: typeof orders.$inferInsert.paymentStatus;
      if (daysAgo > 12) {
        status =
          statusRoll > 0.94
            ? "refunded"
            : statusRoll > 0.9
              ? "cancelled"
              : statusRoll > 0.32
                ? "delivered"
                : "shipped";
        paymentStatus =
          status === "refunded"
            ? "refunded"
            : status === "cancelled"
              ? "failed"
              : "paid";
      } else if (daysAgo > 3) {
        status = statusRoll > 0.85 ? "delivered" : "shipped";
        paymentStatus = "paid";
      } else if (daysAgo > 0) {
        status =
          statusRoll > 0.45
            ? "paid"
            : statusRoll > 0.2
              ? "shipped"
              : "pending_payment";
        paymentStatus = status === "pending_payment" ? "pending" : "paid";
      } else {
        status = statusRoll > 0.5 ? "paid" : "pending_payment";
        paymentStatus = status === "paid" ? "paid" : "pending";
      }

      const lineCount = between(1, 3);
      const chosen = new Set<string>();
      const items: (typeof orderItems.$inferInsert)[] = [];
      let subtotal = 0;
      let cost = 0;
      for (let line = 0; line < lineCount; line += 1) {
        const product = pick(buyable);
        if (chosen.has(product.id)) continue;
        chosen.add(product.id);
        const qty = between(1, 3);
        subtotal += product.priceCents * qty;
        cost += (product.costCents ?? 0) * qty;
        items.push({
          orderId: "",
          productId: product.id,
          name: product.name,
          sku: product.sku,
          qty,
          unitPriceCents: product.priceCents,
          unitCostCents: product.costCents ?? 0,
        });
      }
      const shipping = subtotal > 15000 ? 0 : 1295;
      const tax = Math.round(subtotal * 0.08);
      const address = pick(CITIES);
      const orderIndex = orderValues.length;
      orderCounter += between(1, 3);

      orderValues.push({
        orderNo: `#${orderCounter}`,
        customerId: customer.id,
        status,
        paymentStatus,
        channel: pick(CHANNELS),
        subtotalCents: subtotal,
        shippingCents: shipping,
        taxCents: tax,
        totalCents: subtotal + shipping + tax,
        shippingAddress: {
          line1: `${between(12, 980)} ${pick(["Maple", "Cedar", "Pine", "Harbor", "Union"])} St`,
          city: address.city,
          region: address.region,
          postalCode: address.postal,
          country: address.country,
        },
        createdAt,
        paidAt: paymentStatus === "paid" ? createdAt : null,
        shippedAt: ["shipped", "delivered"].includes(status)
          ? new Date(createdAt.getTime() + 86_400_000 * 2)
          : null,
        deliveredAt:
          status === "delivered"
            ? new Date(createdAt.getTime() + 86_400_000 * 5)
            : null,
        updatedAt: createdAt,
      });
      itemsByOrder.push({ index: orderIndex, items });
      orderCosts[orderIndex] = cost;
    }
  }

  const orderRows = await db
    .insert(orders)
    .values(orderValues)
    .returning({ id: orders.id, orderNo: orders.orderNo });

  const ordersPerCustomer = new Map<string, number>();
  for (const order of orderValues) {
    if (!order.customerId) continue;
    ordersPerCustomer.set(
      order.customerId,
      (ordersPerCustomer.get(order.customerId) ?? 0) + 1
    );
  }
  const busiestCustomerId = [...ordersPerCustomer.entries()].sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0];
  if (busiestCustomerId) {
    await db
      .update(customers)
      .set({ name: "Asha Menon", email: env.SEED_BUYER_EMAIL })
      .where(sql`${customers.id} = ${busiestCustomerId}`);
  }
  await ensureBuyerUser();

  const allItems: (typeof orderItems.$inferInsert)[] = [];
  for (const group of itemsByOrder) {
    const order = orderRows[group.index];
    if (!order) continue;
    for (const item of group.items)
      allItems.push({ ...item, orderId: order.id });
  }
  await db.insert(orderItems).values(allItems);

  const eventValues: (typeof orderEvents.$inferInsert)[] = [];
  orderValues.forEach((order, index) => {
    const orderId = orderRows[index]?.id;
    if (!orderId) return;
    eventValues.push({
      orderId,
      type: "order.created",
      message: "Order placed",
      createdAt: order.createdAt,
    });
    if (order.paymentStatus === "paid") {
      eventValues.push({
        orderId,
        type: "payment.succeeded",
        message: "Payment captured",
        createdAt: order.paidAt ?? order.createdAt,
      });
    }
    if (order.shippedAt) {
      eventValues.push({
        orderId,
        type: "order.shipped",
        message: "Marked as shipped",
        createdAt: order.shippedAt,
      });
    }
    if (order.deliveredAt) {
      eventValues.push({
        orderId,
        type: "order.delivered",
        message: "Delivered to customer",
        createdAt: order.deliveredAt,
      });
    }
    if (order.status === "refunded") {
      eventValues.push({
        orderId,
        type: "order.refunded",
        message: "Refund issued",
        createdAt: order.createdAt,
      });
    }
  });
  await db.insert(orderEvents).values(eventValues);

  const paidOrderIndices = orderValues
    .map((order, index) => ({ order, index }))
    .filter(({ order }) => order.paymentStatus === "paid");

  const transactionValues: (typeof transactions.$inferInsert)[] =
    paidOrderIndices.map(({ order, index }, n) => {
      const amount = order.totalCents;
      const fee = Math.round(amount * 0.029) + 30;
      return {
        orderId: orderRows[index]?.id ?? "",
        provider: "stripe",
        providerRef: `pi_3${between(100000, 999999)}${n}`,
        amountCents: amount,
        feeCents: fee,
        netCents: amount - fee,
        status: "succeeded",
        createdAt: order.createdAt ?? new Date(),
      };
    });
  await db.insert(transactions).values(transactionValues);

  const invoiceValues: (typeof invoices.$inferInsert)[] = paidOrderIndices
    .slice(0, 150)
    .map(({ order, index }, n) => ({
      invoiceNo: `INV-2026-${String(1000 + n)}`,
      orderId: orderRows[index]?.id ?? "",
      status: "paid",
      totalCents: order.totalCents,
      issuedAt: order.createdAt ?? new Date(),
      paidAt: order.paidAt ?? order.createdAt ?? new Date(),
    }));
  await db.insert(invoices).values(invoiceValues);

  const noteCandidates = customerRows
    .filter((customer) => customer.segment !== "retailer")
    .slice(0, 8);
  for (const customer of noteCandidates) {
    await db
      .update(customers)
      .set({
        notes:
          "Prefers consolidated monthly invoicing. Ships to the warehouse dock.",
      })
      .where(sql`${customers.id} = ${customer.id}`);
  }

  const day = 86_400_000;
  const now = Date.now();
  await db.insert(discounts).values([
    {
      code: "WELCOME10",
      type: "percent",
      value: 10,
      minSpendCents: 5000,
      usageLimit: 500,
      usedCount: 217,
      perCustomerLimit: 1,
      firstOrderOnly: true,
      startsAt: new Date(now - 60 * day),
      endsAt: new Date(now + 90 * day),
    },
    {
      code: "FREESHIP50",
      type: "free_shipping",
      value: 0,
      minSpendCents: 5000,
      usageLimit: 1000,
      usedCount: 488,
      perCustomerLimit: 3,
      startsAt: new Date(now - 40 * day),
      endsAt: new Date(now + 40 * day),
    },
    {
      code: "BULK25",
      type: "percent",
      value: 25,
      minSpendCents: 50000,
      usageLimit: 100,
      usedCount: 34,
      perCustomerLimit: 2,
      scope: "categories",
      startsAt: new Date(now - 20 * day),
      endsAt: new Date(now + 30 * day),
    },
    {
      code: "SAVE20",
      type: "fixed",
      value: 2000,
      minSpendCents: 15000,
      usageLimit: null as unknown as number,
      usedCount: 96,
      perCustomerLimit: 1,
      startsAt: new Date(now - 90 * day),
      endsAt: null,
    },
    {
      code: "SPRINGSALE",
      type: "percent",
      value: 15,
      minSpendCents: 0,
      usageLimit: 200,
      usedCount: 200,
      perCustomerLimit: 1,
      startsAt: new Date(now - 120 * day),
      endsAt: new Date(now - 10 * day),
      enabled: false,
    },
    {
      code: "VIPEARLY",
      type: "percent",
      value: 30,
      minSpendCents: 25000,
      usageLimit: 50,
      usedCount: 0,
      perCustomerLimit: 1,
      startsAt: new Date(now + 7 * day),
      endsAt: new Date(now + 21 * day),
    },
  ]);

  await db.insert(contentPages).values([
    {
      kind: "page",
      title: "About us",
      slug: "about-us",
      excerpt: "Who we are and why we sell the gear we sell.",
      body: "OpenCart started in a garage in 2019 with three headphones and a stubborn idea: good hardware should arrive on time and work.\n\nToday we ship from two warehouses and stand behind every product with a 30-day return window.",
      status: "published",
      publishedAt: new Date(now - 120 * day),
    },
    {
      kind: "page",
      title: "Shipping policy",
      slug: "shipping-policy",
      excerpt: "Delivery windows, carriers and free shipping thresholds.",
      body: "Orders placed before 2pm ship the same business day. Domestic delivery takes 2–4 business days; international 5–10.\n\nFree shipping applies to orders over ₹1,499 after discounts.",
      status: "published",
      publishedAt: new Date(now - 90 * day),
    },
    {
      kind: "page",
      title: "Returns and refunds",
      slug: "returns-refunds",
      excerpt: "How to send something back within 30 days.",
      body: "Anything unopened can go back within 30 days. Opened items with a fault are covered for 12 months. Refunds land on the original payment method within five business days.",
      status: "published",
      publishedAt: new Date(now - 60 * day),
    },
    {
      kind: "page",
      title: "Terms of service",
      slug: "terms-of-service",
      excerpt: "The legal fine print, kept readable.",
      body: "By ordering you agree to the prices shown at checkout, our shipping policy and our returns policy.",
      status: "draft",
    },
    {
      kind: "post",
      title: "How we test headphones before they reach the shelf",
      slug: "how-we-test-headphones",
      excerpt: "Four weeks, three engineers and a calibrated microphone.",
      body: "Every headphone model spends a month on the bench. We measure frequency response, check ANC at three noise floors and run a 40-hour battery loop.",
      status: "published",
      publishedAt: new Date(now - 14 * day),
    },
    {
      kind: "post",
      title: "Spring collection preview",
      slug: "spring-collection-preview",
      excerpt: "A first look at what lands in March.",
      body: "Draft notes for the spring launch. Replace this copy before publishing.",
      status: "draft",
    },
  ]);

  const metricsByDay = new Map<
    string,
    { orders: number; revenue: number; cost: number }
  >();
  orderValues.forEach((order, index) => {
    const dayKey = order.createdAt?.toISOString().slice(0, 10);
    if (!dayKey) return;
    const bucket = metricsByDay.get(dayKey) ?? {
      orders: 0,
      revenue: 0,
      cost: 0,
    };
    bucket.orders += 1;
    if (order.paymentStatus === "paid") {
      bucket.revenue += order.totalCents;
      bucket.cost += orderCosts[index] ?? 0;
    }
    metricsByDay.set(dayKey, bucket);
  });

  const metricValues: (typeof dailyMetrics.$inferInsert)[] = [];
  for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo -= 1) {
    const day = dayOffset(daysAgo);
    const dayKey = day.toISOString().slice(0, 10);
    const bucket = metricsByDay.get(dayKey) ?? {
      orders: 0,
      revenue: 0,
      cost: 0,
    };
    const trend = 1 + ((DAYS - daysAgo) / DAYS) * 0.55;
    const weekdayFactor =
      [0.66, 0.93, 1.14, 1.02, 1.08, 1.04, 0.74][day.getUTCDay()] ?? 1;
    const visitors = Math.round(between(2150, 2400) * trend * weekdayFactor);
    metricValues.push({
      day: dayKey,
      pageViews: Math.round(visitors * (2.5 + rand() * 0.6)),
      visitors,
      clicks: Math.round(visitors * (0.4 + rand() * 0.12)),
      orderCount: bucket.orders,
      revenueCents: bucket.revenue,
      profitCents: Math.max(0, bucket.revenue - bucket.cost),
      newCustomers: between(3, 16),
    });
  }
  await db.insert(dailyMetrics).values(metricValues);

  console.log(
    `Seeded ${productRows.length} products, ${customerRows.length} customers, ${orderRows.length} orders across ${DAYS} days.`
  );
  console.log(
    `Owner login: ${env.SEED_ADMIN_EMAIL} / ${env.SEED_ADMIN_PASSWORD}`
  );
  console.log(
    `Buyer login: ${env.SEED_BUYER_EMAIL} / ${env.SEED_BUYER_PASSWORD}`
  );
}

seed()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error(error);
    await pool.end();
    process.exit(1);
  });
