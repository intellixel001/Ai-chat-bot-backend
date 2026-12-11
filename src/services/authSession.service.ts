import jwt from "jsonwebtoken";
import type { CookieOptions, Response } from "express";
import { environment } from "../config/environment";

const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: environment.NODE_ENV === "production" || environment.AUTH_COOKIE_SAME_SITE === "none",
    sameSite: environment.AUTH_COOKIE_SAME_SITE,
    path: "/",
    domain: environment.AUTH_COOKIE_DOMAIN || undefined,
  };
}

export function setSessionCookie(response: Response, userId: string): void {
  const token = jwt.sign({}, environment.JWT_SECRET, {
    subject: userId,
    issuer: "intelixell-api",
    audience: "intelixell-web",
    expiresIn: "7d",
  });
  response.cookie(environment.AUTH_COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: sessionDurationMs,
  });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(environment.AUTH_COOKIE_NAME, cookieOptions());
}

export function sessionCookieOptions(): CookieOptions {
  return cookieOptions();
}
