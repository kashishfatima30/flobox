import { Router } from "express";
import { mailSyncController } from "../controllers/mailSync.middleware";

const mailSyncRouter = Router();

mailSyncRouter.post("/", mailSyncController);

export default mailSyncRouter;
