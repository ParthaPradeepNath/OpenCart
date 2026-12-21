import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/finances.controller";

export async function financesRoutes(app: FastifyInstance) {
  app.get("/invoices", controller.getInvoices);
  app.get("/invoices/:id", controller.getInvoicesId);
  app.get("/transactions", controller.getTransactions);
  app.get("/reports/sales", controller.getReportsSales);
  app.get("/finances/summary", controller.getFinancesSummary);
  app.get("/finances/tax", controller.getFinancesTax);
}
