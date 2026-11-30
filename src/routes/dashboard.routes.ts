import { Router } from "express";
import { isAuthenticated } from "../middlewares/authenticatedMiddleWare";
import { getDashboard } from "../controllers/dashboard.controller";

const router = Router();

// open to every signed-in user: the service decides, section by
// section, what this user's role and tab access allow
router.get("/", isAuthenticated, getDashboard);

export default router;
