import { z } from "zod";

export const widgetChatSchema = z.object({
  workspaceId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid workspace identifier"),
  message: z.string().trim().min(1).max(2000),
  conversationId: z.string().trim().max(100).optional(),
});
