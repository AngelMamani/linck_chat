import { Router } from "express";
import {
  createChannel,
  getChannelsByServer,
  getChannelById,
  deleteChannel,
} from "../controllers/channel.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, createChannel);
router.get("/server/:serverId", getChannelsByServer);
router.delete("/:id", requireAuth, deleteChannel);
router.get("/:id", getChannelById);

export default router;
