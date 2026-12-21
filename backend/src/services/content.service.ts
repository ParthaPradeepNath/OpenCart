import { and, desc, eq, ilike, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import { contentPages } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
