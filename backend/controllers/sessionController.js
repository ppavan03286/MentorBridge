import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Session from "../models/Session.js";
import User from "../models/User.js";

const populatePeople = (query) =>
  query.populate("student mentor", "name email jobTitle company");

export async function createSession(req, res) {
  try {
    const { mentor, date, duration = 30, topic } = req.body;

    if (!mentor || !mongoose.isValidObjectId(mentor)) {
      return res.status(400).json({ message: "Please select a valid mentor." });
    }

    const scheduledDate = new Date(date);
    if (!date || Number.isNaN(scheduledDate.getTime())) {
      return res.status(400).json({ message: "Please provide a valid session date and time." });
    }
    if (scheduledDate.getTime() <= Date.now()) {
      return res.status(400).json({ message: "A session must be scheduled for a future date and time." });
    }

    const sessionDuration = Number(duration);
    if (!Number.isFinite(sessionDuration) || sessionDuration < 15 || sessionDuration > 240) {
      return res.status(400).json({ message: "Session duration must be between 15 and 240 minutes." });
    }

    const mentorUser = await User.findById(mentor).select("_id role");
    if (!mentorUser || mentorUser.role !== "mentor") {
      return res.status(400).json({ message: "The selected account is not a valid mentor." });
    }

    const session = await Session.create({
      student: req.user._id,
      mentor,
      date: scheduledDate,
      duration: sessionDuration,
      topic: typeof topic === "string" && topic.trim() ? topic.trim() : "Mentorship Session",
    });

    return res.status(201).json(await populatePeople(Session.findById(session._id)));
  } catch (error) {
    console.error("createSession:", error);
    return res.status(500).json({ message: "Unable to schedule the session right now." });
  }
}

export async function listSessions(req, res) {
  try {
    const filter = req.user.role === "mentor"
      ? { mentor: req.user._id }
      : { student: req.user._id };
    const sessions = await populatePeople(Session.find(filter).sort({ date: 1 }));
    return res.json(sessions);
  } catch (error) {
    console.error("listSessions:", error);
    return res.status(500).json({ message: "Unable to load sessions." });
  }
}


export async function respondToSession(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID." });
    }
    const { status } = req.body;
    if (!["scheduled", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Response must be accept (scheduled) or decline (cancelled)." });
    }

    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: "Session not found." });
    if (String(session.mentor) !== String(req.user._id)) {
      return res.status(403).json({ message: "Only the assigned mentor can respond to this booking." });
    }
    if (session.status !== "pending") {
      return res.status(409).json({ message: "This booking has already been answered." });
    }
    if (status === "scheduled" && new Date(session.date).getTime() <= Date.now()) {
      return res.status(400).json({ message: "This session time has passed. Ask the student to book a future time." });
    }

    session.status = status;
    await session.save();
    return res.json({
      message: status === "scheduled" ? "Session accepted." : "Session declined.",
      session: await populatePeople(Session.findById(session._id)),
    });
  } catch (error) {
    console.error("respondToSession:", error);
    return res.status(500).json({ message: "Unable to update this booking." });
  }
}

// Returns the meeting room only to the session's student/mentor and only during
// the permitted join window. The public Jitsi service does not provide private
// room authorization by itself; see README for production security notes.
export async function getMeeting(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID." });
    }

    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: "Session not found." });

    const userId = String(req.user._id);
    const isStudent = String(session.student) === userId;
    const isMentor = String(session.mentor) === userId;
    if (!isStudent && !isMentor) {
      return res.status(403).json({ message: "You are not a participant in this session." });
    }

    if (session.status === "pending") {
      return res.status(409).json({ message: "The mentor must accept this booking before the video call can be joined." });
    }
    if (session.status === "cancelled") {
      return res.status(409).json({ message: "This session has been cancelled." });
    }
    if (session.status === "completed") {
      return res.status(409).json({ message: "This session has already been completed." });
    }

    const start = new Date(session.date).getTime();
    const end = start + Number(session.duration || 30) * 60 * 1000;
    const now = Date.now();
    const earlyJoinMs = 5 * 60 * 1000;

    if (now < start - earlyJoinMs) {
      return res.status(403).json({
        message: `You can join this session 5 minutes before it starts (${new Date(start).toLocaleString()}).`,
        availableAt: new Date(start - earlyJoinMs).toISOString(),
      });
    }
    if (now >= end) {
      return res.status(403).json({ message: "The scheduled session time has ended." });
    }

    if (!session.meetingRoomId) {
      session.meetingRoomId = randomUUID();
      await session.save();
    }

    return res.json({
      sessionId: session._id,
      roomName: `MentorBridge-${session.meetingRoomId}`,
      scheduledAt: session.date,
      duration: session.duration,
      topic: session.topic,
    });
  } catch (error) {
    console.error("getMeeting:", error);
    return res.status(500).json({ message: "Unable to prepare the video meeting." });
  }
}

export async function completeSession(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid session ID." });
    }
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: "Session not found." });

    const userId = String(req.user._id);
    if (String(session.student) !== userId && String(session.mentor) !== userId) {
      return res.status(403).json({ message: "You are not a participant in this session." });
    }
    if (session.status === "cancelled") {
      return res.status(409).json({ message: "A cancelled session cannot be completed." });
    }
    if (session.status !== "scheduled") {
      return res.status(409).json({ message: "Only an accepted session can be marked completed." });
    }

    const end = new Date(session.date).getTime() + Number(session.duration || 30) * 60 * 1000;
    if (Date.now() < end) {
      return res.status(403).json({ message: "You can mark this session complete after its scheduled end time." });
    }

    session.status = "completed";
    await session.save();
    return res.json({ message: "Session marked as completed.", session });
  } catch (error) {
    console.error("completeSession:", error);
    return res.status(500).json({ message: "Unable to complete the session." });
  }
}
