import mongoose, { InferSchemaType } from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
    emailVerified: { type: Date, default: null },
    image: { type: String, default: null },
    passwordHash: { type: String, select: false },
    googleSubject: { type: String, sparse: true, unique: true },
    role: { type: String, enum: ["pending", "admin", "super_admin"], default: "pending", index: true },
  },
  { timestamps: true, versionKey: false, collection: "users" },
);

export type UserType = InferSchemaType<typeof userSchema>;
export const User = mongoose.models.User ?? mongoose.model("User", userSchema);
