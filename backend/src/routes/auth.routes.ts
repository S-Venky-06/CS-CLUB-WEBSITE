import { Router } from "express";
import { googleLogin, getMe, logout } from "../controllers/index.js";
import { requireAuth } from "../middleware/index.js";
import { signInRateLimiter } from "../middleware/rateLimiters.js";
import { validate, googleLoginSchema } from "../validators/index.js";

const router = Router();

/** POST /api/v1/auth/google */
router.post("/google", signInRateLimiter, validate(googleLoginSchema), googleLogin);

/** GET /api/v1/auth/me */
router.get("/me", requireAuth, getMe);

/** POST /api/v1/auth/logout */
router.post("/logout", requireAuth, logout);

export default router;
