import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { fileURLToPath } from "node:url";

import { db } from "../../src/db/client";

const MIGRATIONS_FOLDER = fileURLToPath(
  new URL("../../db/migrations", import.meta.url)
);

const TABLES = [
  "reviews",
  "addresses",
  "wishlist_items",
  "ai_messages",
  "audit_log",
  "daily_metrics",
  "order_events",
  "order_items",
  "transactions",
  "invoices",
  "orders",
  "discounts",
  "content_pages",
  "store_settings",
  "customers",
  "products",
  "categories",
  "session",
  "account",
  "verification",
  "user",
];

let migrated: Promise<void> | undefined;

export function ensureTestDb() {
  migrated ??= (async () => {
    try {
      await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    } catch (error) {
      throw new Error(
        `Integration tests need a Postgres database. Run \`bun run db:test:up\` or set TEST_DATABASE_URL.\n\n${String(error)}`
      );
    }
  })();
  return migrated;
}

export async function resetDb() {
  await db.execute(
    sql.raw(
      `TRUNCATE TABLE ${TABLES.map((table) => `"${table}"`).join(", ")} RESTART IDENTITY CASCADE`
    )
  );
}
