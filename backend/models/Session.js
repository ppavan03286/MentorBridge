import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const schema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: Date, required: true, index: true },
    duration: { type: Number, default: 30, min: 15, max: 240 },
    topic: { type: String, trim: true, maxlength: 200, default: "Mentorship Session" },
    status: {
      type: String,
      enum: ["pending", "scheduled", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    // Random room ID is generated on the server. Do not use a predictable session ID.
    meetingRoomId: { type: String, default: () => randomUUID() },
  },
  { timestamps: true }
);

export default mongoose.model("Session", schema);
