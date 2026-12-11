import { Router } from "express";
import { widgetController } from "../controllers/widget.controller";
import { chatRateLimit } from "../middleware/rateLimit";
import { validateBody } from "../middleware/validate";
import { widgetChatSchema } from "../validators/chat.validators";

export const widgetRoutes = Router();

widgetRoutes.post("/chat", chatRateLimit, validateBody(widgetChatSchema), widgetController.chat);
