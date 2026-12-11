import { Router } from "express";
import { authRoutes } from "./auth.routes";
import { healthRoutes } from "./health.routes";
import { widgetRoutes } from "./widget.routes";
import { workspaceRoutes } from "./workspace.routes";

export const routes = Router();

routes.use("/health", healthRoutes);
routes.use("/auth", authRoutes);
routes.use("/workspaces", workspaceRoutes);
routes.use("/widget", widgetRoutes);
