import { migrate } from "drizzle-orm/node-postgres/migrator";
import { fileURLToPath } from "node:url";

import { db, pool } from "./db/client";

const migrationsFolder = fileURLToPath(
  new URL("../db/migrations", import.meta.url)
);

try {
  await migrate(db, { migrationsFolder });
  console.log("Migrations applied.");
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
