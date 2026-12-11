import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphen-separated words"),
  timezone: z.string().trim().min(1).max(100).default("Europe/London"),
  status: z.enum(["draft", "active", "suspended"]).default("draft"),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export const updateWorkspaceSchema = createWorkspaceSchema.partial();
