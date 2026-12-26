import { Router } from "express";
import { me, updateProfile, listMentors, getMentor, listMessageContacts } from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const r = Router();
r.get("/me", protect, me);
r.put("/profile", protect, updateProfile);
r.get("/contacts", protect, listMessageContacts);
r.get("/mentors", protect, listMentors);
r.get("/mentors/:id", protect, getMentor);
export default r;
