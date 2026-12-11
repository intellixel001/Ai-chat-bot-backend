import mongoose, { InferSchemaType } from "mongoose";

const emailVerificationTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    purpose: { type: String, enum: ["verify", "sign_in"], required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true, versionKey: false, collection: "email_verification_tokens" },
);

export type EmailVerificationTokenType = InferSchemaType<typeof emailVerificationTokenSchema>;
export const EmailVerificationToken =
  mongoose.models.EmailVerificationToken ??
  mongoose.model("EmailVerificationToken", emailVerificationTokenSchema);
