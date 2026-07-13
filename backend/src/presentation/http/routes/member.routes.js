import { Router } from "express";
import {
  getMyServers,
  getMembersByServer,
  getServersByUser,
  joinServer,
  leaveServer,
  updateMemberRole,
  removeServerMember,
} from "../controllers/member.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/me", requireAuth, getMyServers);
router.post("/join/:serverId", requireAuth, joinServer);
router.post("/leave/:serverId", requireAuth, leaveServer);
router.patch(
  "/server/:serverId/users/:userId/role",
  requireAuth,
  updateMemberRole,
);
router.delete(
  "/server/:serverId/users/:userId",
  requireAuth,
  removeServerMember,
);
router.get("/server/:serverId", getMembersByServer);
router.get("/user/:userId", getServersByUser);

export default router;
