import type { Request, Response } from "express";
import { Workspace } from "../models/Workspace";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

export const widgetController = {
  chat: asyncHandler(async (req: Request, res: Response) => {
    const workspace = await Workspace.findOne({ _id: req.body.workspaceId, status: "active" }).lean();
    if (!workspace) throw new AppError(404, "Widget workspace is unavailable", "WIDGET_UNAVAILABLE");

    res.json({
      success: true,
      data: {
        conversationId: req.body.conversationId ?? `conv_${Date.now()}`,
        reply: "Thanks for your message. An approved answer is not configured for this workspace yet.",
        source: "fallback",
      },
    });
  }),
};
