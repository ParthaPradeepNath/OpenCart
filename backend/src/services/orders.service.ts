import {
  canTransition,
  ORDER_STATUSES,
  orderListQuerySchema,
  type OrderStatus,
  pageOf,
} from "@opencart/shared";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import {
  customers,
  orderEvents,
  orderItems,
  orders,
  transactions,
} from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
