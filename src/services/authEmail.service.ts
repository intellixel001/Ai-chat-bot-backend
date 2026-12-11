import nodemailer from "nodemailer";
import { environment } from "../config/environment";
import type { UserType } from "../models/User";
import { AppError } from "../utils/AppError";

function createTransporter() {
  if (!environment.SMTP_USER || !environment.SMTP_APP_PASSWORD) {
    throw new AppError(503, "Email delivery is not configured.", "EMAIL_NOT_CONFIGURED");
  }

  return nodemailer.createTransport({
    host: environment.SMTP_HOST,
    port: environment.SMTP_PORT,
    secure: environment.SMTP_SECURE,
    auth: {
      user: environment.SMTP_USER,
      pass: environment.SMTP_APP_PASSWORD.replace(/\s/g, ""),
    },
  });
}

function sender(): string {
  return environment.SMTP_FROM || environment.SMTP_USER;
}

async function sendAccountLink(email: string, token: string, subject: string, action: string): Promise<void> {
  const url = new URL("/verify-email", environment.FRONTEND_URL);
  url.searchParams.set("token", token);
  await createTransporter().sendMail({
    from: sender(),
    to: email,
    subject,
    text: `${action}: ${url.toString()}\n\nThis link expires in 30 minutes. If you did not request it, you can ignore this email.`,
    html: `<p>${action}:</p><p><a href="${url.toString()}">${action}</a></p><p>This link expires in 30 minutes. If you did not request it, you can ignore this email.</p>`,
  });
}

export async function sendVerificationEmail(email: string, token: string): Promise<void> {
  await sendAccountLink(
    email,
    token,
    "Verify your Intelixell account",
    "Verify your email address",
  );
}

export async function sendSignInEmail(email: string, token: string): Promise<void> {
  await sendAccountLink(
    email,
    token,
    "Your Intelixell sign-in link",
    "Sign in to Intelixell",
  );
}

export async function sendNewAccountNotification(user: Pick<UserType, "name" | "email"> & { id: string }): Promise<void> {
  if (!environment.SUPER_ADMIN_EMAIL) {
    throw new AppError(503, "Super-admin notification email is not configured.", "EMAIL_NOT_CONFIGURED");
  }

  await createTransporter().sendMail({
    from: sender(),
    to: environment.SUPER_ADMIN_EMAIL,
    subject: "New Intelixell account verified",
    text: [
      "A new account was created and email-verified.",
      `Name: ${user.name}`,
      `Email: ${user.email}`,
      `User ID: ${user.id}`,
    ].join("\n"),
  });
}
