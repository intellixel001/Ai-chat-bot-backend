import rateLimit, { ipKeyGenerator } from "express-rate-limit";

export const apiRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: "RATE_LIMITED", message: "Too many requests. Please retry later." },
  },
});

export const chatRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (request) => request.ip ?? ipKeyGenerator(request.ip ?? "unknown"),
  message: {
    success: false,
    error: { code: "CHAT_RATE_LIMITED", message: "Too many chat messages. Please retry shortly." },
  },
});
