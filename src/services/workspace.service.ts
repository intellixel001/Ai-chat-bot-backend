import { Workspace, type WorkspaceType } from "../models/Workspace";
import { AppError } from "../utils/AppError";

export const workspaceService = {
  create(payload: WorkspaceType) {
    return Workspace.create(payload);
  },

  async list() {
    return Workspace.find().sort({ createdAt: -1 }).lean();
  },

  async getById(id: string) {
    const workspace = await Workspace.findById(id).lean();
    if (!workspace) throw new AppError(404, "Workspace not found", "WORKSPACE_NOT_FOUND");
    return workspace;
  },

  async update(id: string, payload: Partial<WorkspaceType>) {
    const workspace = await Workspace.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    }).lean();
    if (!workspace) throw new AppError(404, "Workspace not found", "WORKSPACE_NOT_FOUND");
    return workspace;
  },
};
