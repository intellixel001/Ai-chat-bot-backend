import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { environment } from "../config/environment";
import { EmailVerificationToken } from "../models/EmailVerificationToken";
import { User } from "../models/User";
import {
  sendNewAccountNotification,
  sendSignInEmail,
  sendVerificationEmail,
} from "../services/authEmail.service";
import { clearSessionCookie, sessionCookieOptions, setSessionCookie } from "../services/authSession.service";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import bcrypt from "bcryptjs";

const signupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  password: z.string(),
});

const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string(),
});

const verificationSchema = z.object({ token: z.string().min(32).max(256) });
const googleOAuth = new OAuth2Client(
  environment.GOOGLE_CLIENT_ID,
  environment.GOOGLE_CLIENT_SECRET,
  environment.GOOGLE_CALLBACK_URL,
);
const verificationTokenLifetimeMs = 30 * 60 * 1000;
const oauthStateCookie = `${environment.AUTH_COOKIE_NAME}_oauth_state`;

function publicUser(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  image?: string | null;
  role?: string;
}) {
  return {
    id: user._id.toString(),
    name: user.name || user.email,
    email: user.email,
    image: user.image ?? null,
    role: user.role === "admin" || user.role === "super_admin" ? user.role : "pending",
  };
}

function tokenDigest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function passwordForBcrypt(password: string): string {
  return createHash("sha256").update(password, "utf8").digest("hex");
}

function redirectToLogin(response: Response, error: string): void {
  const url = new URL("/login", environment.FRONTEND_URL);
  url.searchParams.set("error", error);
  response.redirect(303, url.toString());
}

export const authController = {
  register: asyncHandler(async (request: Request, response: Response) => {
    const parsed = signupSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        "Enter a name, valid email address, and password.",
        "VALIDATION_ERROR",
      );
    }

    if (!environment.SMTP_USER || !environment.SMTP_APP_PASSWORD) {
      throw new AppError(503, "Email verification is not configured.", "EMAIL_NOT_CONFIGURED");
    }

    const email = parsed.data.email.trim().toLowerCase();
    if (await User.exists({ email })) {
      throw new AppError(409, "An account with this email already exists.", "EMAIL_IN_USE");
    }

    let user;
    try {
      user = await User.create({
        name: parsed.data.name,
        email,
        emailVerified: null,
        passwordHash: await bcrypt.hash(passwordForBcrypt(parsed.data.password), 12),
        role: "pending",
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        throw new AppError(409, "An account with this email already exists.", "EMAIL_IN_USE");
      }
      throw error;
    }

    const rawToken = randomBytes(32).toString("base64url");
    try {
      await EmailVerificationToken.create({
        userId: user._id,
        tokenHash: tokenDigest(rawToken),
        purpose: "verify",
        expiresAt: new Date(Date.now() + verificationTokenLifetimeMs),
      });
    } catch (error) {
      await User.deleteOne({ _id: user._id, emailVerified: null });
      throw error;
    }

    try {
      await sendVerificationEmail(email, rawToken);
    } catch (error) {
      await EmailVerificationToken.deleteMany({ userId: user._id });
      await User.deleteOne({ _id: user._id, emailVerified: null });
      console.error("Email verification delivery failed", error);
      throw new AppError(503, "We could not deliver the verification email. Please try again later.", "EMAIL_DELIVERY_FAILED");
    }

    response.status(201).json({
      success: true,
      data: { message: "Account created. Check your email to verify your address." },
    });
  }),

  verifyEmail: asyncHandler(async (request: Request, response: Response) => {
    const parsed = verificationSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(400, "The verification link is invalid.", "INVALID_TOKEN");
    }

    const token = await EmailVerificationToken.findOneAndDelete({
      tokenHash: tokenDigest(parsed.data.token),
      expiresAt: { $gt: new Date() },
    });
    if (!token) {
      throw new AppError(400, "The verification link is invalid or expired.", "INVALID_TOKEN");
    }

    const user = await User.findById(token.userId);
    if (!user) {
      throw new AppError(404, "The account for this verification link no longer exists.", "USER_NOT_FOUND");
    }

    const newlyVerified = !user.emailVerified;
    user.emailVerified ??= new Date();
    await user.save();

    if (newlyVerified) {
      try {
        await sendNewAccountNotification({
          id: user._id.toString(),
          name: user.name || user.email,
          email: user.email,
        });
      } catch (error) {
        console.error("New-account notification email could not be sent", error);
      }
    }

    const signedIn = token.purpose === "sign_in";
    if (signedIn) setSessionCookie(response, user._id.toString());
    response.json({
      success: true,
      data: {
        message: signedIn
          ? "Email sign-in complete."
          : "Email address verified. You can now sign in.",
        signedIn,
      },
    });
  }),

  sendSignInLink: asyncHandler(async (request: Request, response: Response) => {
    const parsed = z.object({ email: z.email().max(254) }).safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(400, "Enter a valid email address.", "VALIDATION_ERROR");
    }

    const genericResponse = {
      success: true,
      data: { message: "If an account exists for that address, a sign-in link will be sent." },
    };
    const email = parsed.data.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select("_id email");
    if (!user) {
      response.json(genericResponse);
      return;
    }

    const rawToken = randomBytes(32).toString("base64url");
    await EmailVerificationToken.deleteMany({ userId: user._id, purpose: "sign_in" });
    await EmailVerificationToken.create({
      userId: user._id,
      tokenHash: tokenDigest(rawToken),
      purpose: "sign_in",
      expiresAt: new Date(Date.now() + verificationTokenLifetimeMs),
    });
    try {
      await sendSignInEmail(user.email, rawToken);
    } catch (error) {
      await EmailVerificationToken.deleteOne({ tokenHash: tokenDigest(rawToken) });
      console.error("Email sign-in link delivery failed", error);
      throw new AppError(503, "We could not deliver the sign-in email. Please try again later.", "EMAIL_DELIVERY_FAILED");
    }
    response.json(genericResponse);
  }),

  login: asyncHandler(async (request: Request, response: Response) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(400, "Enter a valid email address and password.", "VALIDATION_ERROR");
    }

    const user = await User.findOne({ email: parsed.data.email.trim().toLowerCase() })
      .select("+passwordHash");
    const passwordMatches = user?.passwordHash
      ? await bcrypt.compare(parsed.data.password, user.passwordHash)
        || await bcrypt.compare(passwordForBcrypt(parsed.data.password), user.passwordHash)
      : false;
    if (!passwordMatches) {
      throw new AppError(401, "Email or password is incorrect.", "INVALID_CREDENTIALS");
    }
    if (!user.emailVerified) {
      throw new AppError(403, "Verify your email address before signing in.", "EMAIL_NOT_VERIFIED");
    }

    setSessionCookie(response, user._id.toString());
    response.json({ success: true, data: { user: publicUser(user) } });
  }),

  session: asyncHandler(async (request: Request, response: Response) => {
    if (!request.authUser) {
      throw new AppError(401, "Authentication is required.", "UNAUTHORIZED");
    }
    response.json({ success: true, data: { user: request.authUser } });
  }),

  logout: asyncHandler(async (_request: Request, response: Response) => {
    clearSessionCookie(response);
    response.json({ success: true, data: { message: "Signed out." } });
  }),

  googleStart: asyncHandler(async (_request: Request, response: Response) => {
    if (!environment.GOOGLE_CLIENT_ID || !environment.GOOGLE_CLIENT_SECRET) {
      throw new AppError(503, "Google sign-in is not configured.", "GOOGLE_NOT_CONFIGURED");
    }

    const state = randomBytes(32).toString("base64url");
    response.cookie(oauthStateCookie, state, {
      ...sessionCookieOptions(),
      maxAge: 10 * 60 * 1000,
    });
    response.redirect(googleOAuth.generateAuthUrl({
      access_type: "online",
      prompt: "select_account",
      scope: ["openid", "email", "profile"],
      state,
    }));
  }),

  googleCallback: asyncHandler(async (request: Request, response: Response) => {
    const state = typeof request.query.state === "string" ? request.query.state : "";
    const storedState = request.cookies?.[oauthStateCookie];
    response.clearCookie(oauthStateCookie, sessionCookieOptions());

    if (
      !state ||
      !storedState ||
      state.length !== storedState.length ||
      !timingSafeEqual(Buffer.from(state), Buffer.from(storedState))
    ) {
      redirectToLogin(response, "oauth_state");
      return;
    }

    if (typeof request.query.error === "string" || typeof request.query.code !== "string") {
      redirectToLogin(response, "oauth_failed");
      return;
    }

    const { tokens } = await googleOAuth.getToken(request.query.code);
    if (!tokens.id_token) {
      redirectToLogin(response, "oauth_failed");
      return;
    }

    const ticket = await googleOAuth.verifyIdToken({
      idToken: tokens.id_token,
      audience: environment.GOOGLE_CLIENT_ID,
    });
    const profile = ticket.getPayload();
    if (!profile?.sub || !profile.email || !profile.email_verified) {
      redirectToLogin(response, "unverified_google_email");
      return;
    }

    const email = profile.email.trim().toLowerCase();
    let user = await User.findOne({ googleSubject: profile.sub });
    let isNewUser = false;

    if (!user) {
      user = await User.findOne({ email });
      if (user?.googleSubject && user.googleSubject !== profile.sub) {
        redirectToLogin(response, "account_conflict");
        return;
      }
      if (user) {
        user.googleSubject = profile.sub;
        user.emailVerified ??= new Date();
        user.image = profile.picture ?? user.image;
        await user.save();
      } else {
        user = await User.create({
          name: profile.name?.trim() || email,
          email,
          emailVerified: new Date(),
          image: profile.picture ?? null,
          googleSubject: profile.sub,
          role: "pending",
        });
        isNewUser = true;
      }
    }

    if (isNewUser) {
      try {
        await sendNewAccountNotification({
          id: user._id.toString(),
          name: user.name || user.email,
          email: user.email,
        });
      } catch (error) {
        console.error("New-account notification email could not be sent", error);
      }
    }

    setSessionCookie(response, user._id.toString());
    response.redirect(303, new URL("/dashboard", environment.FRONTEND_URL).toString());
  }),
};

export const authPublicConfig = {
  googleEnabled: Boolean(environment.GOOGLE_CLIENT_ID && environment.GOOGLE_CLIENT_SECRET),
  emailVerificationEnabled: Boolean(environment.SMTP_USER && environment.SMTP_APP_PASSWORD),
};
