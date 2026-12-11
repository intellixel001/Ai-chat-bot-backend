import type { RequestHandler } from "express";
import { isAllowedOrigin } from "./originPolicy";

export const requireTrustedOrigin: RequestHandler = (request, response, next) => {
  const origin = request.get("origin");

  if (!origin || !isAllowedOrigin(origin)) {
    response.status(403).json({
      success: false,
      error: { code: "UNTRUSTED_ORIGIN", message: "This request origin is not allowed." },
    });
    return;
  }

  next();
};
