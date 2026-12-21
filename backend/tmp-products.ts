import { asc, eq } from "drizzle-orm";
import { db } from "./src/db/client";
import { categories, products } from "./src/db/schema";

const rows = await db
  .select({ name: products.name, slug: products.slug, status: products.status, category: categories.name })
  .from(products)
  .leftJoin(categories, eq(categories.id, products.categoryId))
  .orderBy(asc(categories.name), asc(products.name));

console.log(JSON.stringify(rows, null, 1));
