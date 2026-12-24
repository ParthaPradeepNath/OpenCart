import { Router } from "express";

import * as controller from "../controllers/media.controller";

export const mediaRoutes = Router();

mediaRoutes.use("/media/files", controller.getMediaFile);
