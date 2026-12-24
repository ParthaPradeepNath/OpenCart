import { Router } from "express";

import * as controller from "../controllers/customers.controller";

export const customersRoutes = Router();
customersRoutes.get("/customers", controller.getCustomers);
customersRoutes.get("/customers/:id", controller.getCustomersId);
customersRoutes.patch("/customers/:id", controller.patchCustomersId);
customersRoutes.post(
  "/customers/:id/anonymise",
  controller.postCustomersIdAnonymise
);
