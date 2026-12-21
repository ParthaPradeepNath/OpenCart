import {
  CATALOG_DEFAULT_LIMIT,
  CATALOG_MAX_LIMIT,
  ORDER_PAGE_LIMIT,
} from "../constants/store";
import { env } from "../env";

export const appConfig = {
  corsOrigins: [...[env.ADMIN_ORIGIN]],
  trustProxy: true,
  catalog: { defaultLimit: CATALOG_DEFAULT_LIMIT, maxLimit: CATALOG_MAX_LIMIT },
  orders: { pageLimit: ORDER_PAGE_LIMIT },
  shipping: { freeFrom: "free", standard: "standard", express: "express" },
};

export type AppConfig = typeof appConfig;
