import { Router } from "express";
import { login, register } from "../auth/auth.controller";
import { authenticateToken } from "../middlewares/auth.middleware";

const router = Router();

// Public routes
router.post("/login", login);

// Protected routes - require authentication
router.use(authenticateToken);
router.post("/register", register);

export default router;