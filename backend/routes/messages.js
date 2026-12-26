import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { sendMessage, conversation } from "../controllers/messageController.js";

const r = Router();
r.use(protect);
r.post("/", sendMessage);
r.get("/:userId", conversation);
export default r;
