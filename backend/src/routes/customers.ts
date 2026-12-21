import type { FastifyInstance } from "fastify";

import * as controller from "../controllers/customers.controller";

export async function customersRoutes(app: FastifyInstance) {
  app.get("/customers", controller.getCustomers);
  app.get("/customers/:id", controller.getCustomersId);
  app.patch("/customers/:id", controller.patchCustomersId);
  app.post("/customers/:id/anonymise", controller.postCustomersIdAnonymise);
}
