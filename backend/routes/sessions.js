import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  createSession,
  listSessions,
  getMeeting,
  completeSession,
  respondToSession,
} from "../controllers/sessionController.js";

const router = Router();
router.use(protect);
router.post("/", authorize("student"), createSession);
router.get("/mine", listSessions);
router.patch("/:id/respond", authorize("mentor"), respondToSession);
router.get("/:id/meeting", getMeeting);
router.post("/:id/complete", completeSession);

export default router;
