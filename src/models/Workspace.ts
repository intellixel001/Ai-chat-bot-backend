import mongoose, { InferSchemaType } from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
    timezone: { type: String, required: true, default: "Europe/London", maxlength: 100 },
    status: { type: String, enum: ["draft", "active", "suspended"], default: "draft", index: true },
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
    plan: {
      name: { type: String, default: "starter" },
      status: { type: String, enum: ["trial", "active", "past_due", "cancelled"], default: "trial" },
      limits: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
  },
  { timestamps: true, versionKey: false },
);

export type WorkspaceType = InferSchemaType<typeof workspaceSchema>;
export const Workspace = mongoose.models.Workspace ?? mongoose.model("Workspace", workspaceSchema);
