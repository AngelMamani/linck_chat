import { Router } from "express";
import {
  getDirectMessages,
  listDirectConversations,
  openDirectConversation,
} from "../controllers/direct-message.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, listDirectConversations);
router.post("/", requireAuth, openDirectConversation);
router.get("/:conversationId/messages", requireAuth, getDirectMessages);

export default router;
