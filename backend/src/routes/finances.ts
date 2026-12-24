import { Router } from "express";

import * as controller from "../controllers/finances.controller";

export const financesRoutes = Router();
financesRoutes.get("/invoices", controller.getInvoices);
financesRoutes.get("/invoices/:id", controller.getInvoicesId);
financesRoutes.get("/transactions", controller.getTransactions);
financesRoutes.get("/reports/sales", controller.getReportsSales);
financesRoutes.get("/finances/summary", controller.getFinancesSummary);
financesRoutes.get("/finances/tax", controller.getFinancesTax);
