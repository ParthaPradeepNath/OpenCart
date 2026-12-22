import { desc, eq } from "drizzle-orm";

import { db } from "../db/client";
import { contentPages, products } from "../db/schema";
import { env } from "../env";

const base = () => env.ADMIN_ORIGIN.replace(/\/+$/, "");

const STATIC_ROUTES = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/shop", changefreq: "daily", priority: "0.9" },
];

function urlEntry(
  path: string,
  options: { lastmod?: string; changefreq?: string; priority?: string } = {}
) {
  const parts = [`    <loc>${base()}${path}</loc>`];
  if (options.lastmod) parts.push(`    <lastmod>${options.lastmod}</lastmod>`);
  if (options.changefreq)
    parts.push(`    <changefreq>${options.changefreq}</changefreq>`);
  if (options.priority)
    parts.push(`    <priority>${options.priority}</priority>`);
  return `  <url>\n${parts.join("\n")}\n  </url>`;
}

export async function sitemapXml() {
  const [productRows, pageRows] = await Promise.all([
    db
      .select({ slug: products.slug, updatedAt: products.updatedAt })
      .from(products)
      .where(eq(products.status, "active"))
      .orderBy(desc(products.updatedAt)),
    db
      .select({ slug: contentPages.slug, updatedAt: contentPages.updatedAt })
      .from(contentPages)
      .where(eq(contentPages.status, "published"))
      .orderBy(desc(contentPages.updatedAt)),
  ]);

  const entries = [
    ...STATIC_ROUTES.map((route) => urlEntry(route.path, route)),
    ...productRows.map((row) =>
      urlEntry(`/product/${row.slug}`, {
        lastmod: row.updatedAt.toISOString(),
        changefreq: "weekly",
        priority: "0.8",
      })
    ),
    ...pageRows.map((row) =>
      urlEntry(`/pages/${row.slug}`, {
        lastmod: row.updatedAt.toISOString(),
        changefreq: "monthly",
        priority: "0.5",
      })
    ),
  ];

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
  ].join("\n");
}

export function robotsTxt() {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /account",
    "Disallow: /checkout",
    "Disallow: /order",
    "Disallow: /login",
    "Disallow: /signup",
    "",
    `Sitemap: ${base()}/sitemap.xml`,
    "",
  ].join("\n");
}
