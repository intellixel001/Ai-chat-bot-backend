import type { Request, Response } from "express";
import { workspaceService } from "../services/workspace.service";
import { asyncHandler } from "../utils/asyncHandler";

export const workspaceController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const workspace = await workspaceService.create(req.body);
    res.status(201).json({ success: true, data: workspace });
  }),

  list: asyncHandler(async (_req: Request, res: Response) => {
    const workspaces = await workspaceService.list();
    res.json({ success: true, data: workspaces });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const workspace = await workspaceService.getById(id);
    res.json({ success: true, data: workspace });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const workspace = await workspaceService.update(id, req.body);
    res.json({ success: true, data: workspace });
  }),
};
