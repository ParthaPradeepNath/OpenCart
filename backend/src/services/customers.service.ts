import { CUSTOMER_SEGMENTS, pageOf, paginationSchema } from "@opencart/shared";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import { customers, orders } from "../db/schema";
import type { ShippingAddress } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";

export const PUBLIC_EMAIL = "anonymised@example.invalid";
