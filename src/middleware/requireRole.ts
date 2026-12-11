import type { Request, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { environment } from "../config/environment";
import { User } from "../models/User";
import { asyncHandler } from "../utils/asyncHandler";

export type AppRole = "pending" | "admin" | "super_admin";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: AppRole;
}

async function loadAuthenticatedUser(request: Request): Promise<AuthenticatedUser | null> {
  const authorization = request.get("authorization");
  const bearer = /^Bearer\s+(\S+)$/i.exec(authorization ?? "")?.[1];
  const token = bearer ?? request.cookies?.[environment.AUTH_COOKIE_NAME];
  if (!token) return null;

  let subject: string;
  try {
    const payload = jwt.verify(token, environment.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "intelixell-api",
      audience: "intelixell-web",
    });
    if (typeof payload === "string" || !payload.sub) return null;
    subject = payload.sub;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }

  const user = await User.findById(subject)
    .select("_id name email image role")
    .lean();
  if (!user) return null;

  const role: AppRole =
    user.role === "admin" || user.role === "super_admin" ? user.role : "pending";
  return {
    id: user._id.toString(),
    name: user.name || user.email,
    email: user.email,
    image: user.image ?? null,
    role,
  };
}

export const requireAuth: RequestHandler = asyncHandler(async (request, response, next) => {
  const user = await loadAuthenticatedUser(request);
  if (!user) {
    response.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Authentication is required." },
    });
    return;
  }

  request.authUser = user;
  next();
});

export function requireRole(...allowedRoles: AppRole[]): RequestHandler {
  return asyncHandler(async (request, response, next) => {
    const user = await loadAuthenticatedUser(request);
    if (!user) {
      response.status(401).json({
        success: false,
        error: { code: "UNAUTHORIZED", message: "Authentication is required." },
      });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      response.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "Your role cannot access this resource." },
      });
      return;
    }

    request.authUser = user;
    next();
  });
}
