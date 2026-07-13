import { Router } from "express";
import {
  createInvitation,
  getInvitations,
  getInvitationByCode,
  joinByInvitation,
  disableInvitation,
} from "../controllers/invitation.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, createInvitation);
router.get("/", requireAuth, getInvitations);
router.get("/:code", getInvitationByCode);
router.post("/join/:code", requireAuth, joinByInvitation);
router.patch("/:code/disable", requireAuth, disableInvitation);

export default router;
