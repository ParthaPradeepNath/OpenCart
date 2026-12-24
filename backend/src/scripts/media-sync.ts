/**
 * Moves the seeded catalogue images into object storage.
 *
 *   bun run media:sync            upload whatever is missing
 *   bun run media:sync --force    re-download and re-upload everything
 *   bun run media:sync --check    report what is missing without writing
 *
 * The source images are the remote Unsplash / Burst URLs that used to be
 * hot-linked by the storefront (see src/media.ts). After this runs, the
 * database only stores object keys and every URL is produced by
 * services/media.service.ts.
 */
import { eq, isNull } from "drizzle-orm";

import { db } from "../db/client";
import { categories, products } from "../db/schema";
import { detectImage } from "../lib/image";
import { categoryImage, productImage } from "../media";
import { storage } from "../services/storage.service";

const args = new Set(process.argv.slice(2));
const force = args.has("--force");
const check = args.has("--check");

type Job = {
  kind: "product" | "category";
  id: string;
  slug: string;
  source: string;
  prefix: string;
  currentKey: string | null;
};

async function buildJobs(): Promise<Job[]> {
  const productRows = await db
    .select({
      id: products.id,
      slug: products.slug,
      imageKey: products.imageKey,
    })
    .from(products);
  const categoryRows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      imageKey: categories.imageKey,
    })
    .from(categories);

  const jobs: Job[] = [];
  for (const row of productRows) {
    const source = productImage(row.slug);
    if (!source) continue;
    jobs.push({
      kind: "product",
      id: row.id,
      slug: row.slug,
      source,
      prefix: "products",
      currentKey: row.imageKey,
    });
  }
  for (const row of categoryRows) {
    const source = categoryImage(row.slug);
    if (!source) continue;
    jobs.push({
      kind: "category",
      id: row.id,
      slug: row.slug,
      source,
      prefix: "categories",
      currentKey: row.imageKey,
    });
  }
  return jobs;
}

async function exists(key: string) {
  return (await storage.get(key)) !== null;
}

async function main() {
  const jobs = await buildJobs();
  let uploaded = 0;
  let skipped = 0;
  let failed = 0;

  for (const job of jobs) {
    const target = `${job.prefix}/${job.slug}`;
    if (!force && job.currentKey && (await exists(job.currentKey))) {
      skipped += 1;
      continue;
    }
    if (check) {
      console.log(`missing  ${job.prefix}/${job.slug}`);
      skipped += 1;
      continue;
    }

    try {
      const response = await fetch(job.source);
      if (!response.ok) throw new Error(`source returned ${response.status}`);
      const body = Buffer.from(await response.arrayBuffer());
      const type = detectImage(body);
      if (!type) throw new Error("source is not a recognised image");
      const key = `${target}.${type.ext}`;

      await storage.put(key, body, type.contentType);
      if (job.kind === "product") {
        await db
          .update(products)
          .set({ imageKey: key, imageUrl: null, updatedAt: new Date() })
          .where(eq(products.id, job.id));
      } else {
        await db
          .update(categories)
          .set({ imageKey: key })
          .where(eq(categories.id, job.id));
      }
      if (job.currentKey && job.currentKey !== key) {
        await storage.delete(job.currentKey).catch(() => undefined);
      }
      uploaded += 1;
      console.log(`uploaded ${key} (${Math.round(body.length / 1024)} KB)`);
    } catch (error) {
      failed += 1;
      console.error(
        `failed   ${target}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  const stillEmpty = await db
    .select({ id: products.id })
    .from(products)
    .where(isNull(products.imageKey));

  console.log(
    `\n${storage.driver === "s3" ? "object storage" : "local disk"}: ${uploaded} uploaded, ${skipped} skipped, ${failed} failed`
  );
  console.log(
    `${stillEmpty.length} product${stillEmpty.length === 1 ? "" : "s"} still without an image`
  );
  if (failed > 0) process.exitCode = 1;
}

await main();
