import { Router } from "express";
import { isAuthenticated } from "../middlewares/authenticatedMiddleWare";
import { authorizeRoles } from "../middlewares/authorizeRoles";
import {
  getBackupManifest,
  getBackupPage,
} from "../controllers/backup.controller";

const router = Router();

// the whole company's records in one file: the admin's alone
router.use(isAuthenticated, authorizeRoles("admin"));

router.get("/manifest", getBackupManifest);
router.get("/data/:key", getBackupPage);

export default router;
