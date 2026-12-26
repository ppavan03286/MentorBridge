import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const email = (process.env.ADMIN_EMAIL || "admin@mentorbridge.local").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "Admin@123456";

if (password.length < 12) {
  throw new Error("ADMIN_PASSWORD must be at least 12 characters long.");
}

await connectDB();
// Keep exactly one administrator account: the configured admin email.
await User.updateMany({ role: "admin", email: { $ne: email } }, { $set: { role: "student" } });
let user = await User.findOne({ email });

if (user) {
  user.name = user.name || "MentorBridge Admin";
  user.role = "admin";
  user.emailVerified = true;
  user.password = await bcrypt.hash(password, 12);
  await user.save();
} else {
  user = await User.create({
    name: "MentorBridge Admin",
    email,
    password: await bcrypt.hash(password, 12),
    role: "admin",
    emailVerified: true,
  });
}

console.log(`Admin account ready for ${email}. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env to use your own credentials.`);
process.exit(0);
