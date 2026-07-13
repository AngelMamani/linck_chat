import { Router } from "express";
import {
  createServer,
  getServers,
  getServerById,
  assertServerOwner,
  updateServerVisibility,
  deleteServer,
} from "../controllers/server.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, createServer);
router.get("/", getServers);
router.post("/:id/assert-owner", requireAuth, assertServerOwner);
router.patch("/:id/visibility", requireAuth, updateServerVisibility);
router.delete("/:id", requireAuth, deleteServer);
router.get("/:id", getServerById);

export default router;
