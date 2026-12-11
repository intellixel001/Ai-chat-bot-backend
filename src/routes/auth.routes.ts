import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authController, authPublicConfig } from "../controllers/auth.controller";
import { requireRole } from "../middleware/requireRole";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin";

const signInRateLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: "AUTH_RATE_LIMITED", message: "Too many sign-in attempts. Try again later." },
  },
});

const registrationRateLimit = rateLimit({
  windowMs: 60 * 60_000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: "SIGNUP_RATE_LIMITED", message: "Too many account registration attempts. Try again later." },
  },
});

export const authRoutes = Router();
authRoutes.use((_request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});

authRoutes.get("/config", (_request, response) => {
  response.json({ success: true, data: authPublicConfig });
});
authRoutes.post("/register", registrationRateLimit, requireTrustedOrigin, authController.register);
authRoutes.post("/verify-email", signInRateLimit, requireTrustedOrigin, authController.verifyEmail);
authRoutes.post("/email-link", signInRateLimit, requireTrustedOrigin, authController.sendSignInLink);
authRoutes.post("/login", signInRateLimit, requireTrustedOrigin, authController.login);
authRoutes.post("/logout", requireTrustedOrigin, authController.logout);
authRoutes.get(
  "/session",
  requireRole("pending", "admin", "super_admin"),
  authController.session,
);
authRoutes.get("/google", authController.googleStart);
authRoutes.get("/google/callback", authController.googleCallback);
