import { Router } from "express";
import { workspaceController } from "../controllers/workspace.controller";
import { requireRole } from "../middleware/requireRole";
import { validateBody } from "../middleware/validate";
import { createWorkspaceSchema, updateWorkspaceSchema } from "../validators/workspace.validators";

export const workspaceRoutes = Router();

workspaceRoutes.use(requireRole("admin", "super_admin"));
workspaceRoutes.post("/", validateBody(createWorkspaceSchema), workspaceController.create);
workspaceRoutes.get("/", workspaceController.list);
workspaceRoutes.get("/:id", workspaceController.getById);
workspaceRoutes.patch("/:id", validateBody(updateWorkspaceSchema), workspaceController.update);
