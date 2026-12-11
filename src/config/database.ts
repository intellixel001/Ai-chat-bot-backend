import mongoose from "mongoose";
import { environment } from "./environment";
import { EmailVerificationToken } from "../models/EmailVerificationToken";
import { User } from "../models/User";

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(environment.MONGODB_URI, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 20,
  });
  await Promise.all([User.init(), EmailVerificationToken.init()]);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
