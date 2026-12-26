import User from "../models/User.js";

export async function me(req, res) {
  res.json(req.user);
}

export async function updateProfile(req, res) {
  try {
    const allowed = ["name", "phone", "location", "bio", "skills", "careerGoal", "education", "company", "jobTitle", "experience", "expertise", "availability", "avatar"];
    const data = {};
    for (const key of allowed) if (req.body[key] !== undefined) data[key] = req.body[key];
    const user = await User.findByIdAndUpdate(req.user._id, data, { new: true }).select("-password");
    res.json(user);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
}

export async function listMentors(req, res) {
  try {
    const { q, skill } = req.query;
    const filter = { role: "mentor" };
    if (q) filter.$or = [{ name: new RegExp(q, "i") }, { company: new RegExp(q, "i") }, { jobTitle: new RegExp(q, "i") }, { expertise: { $regex: q, $options: "i" } }];
    if (skill) filter.$or = [{ skills: { $regex: skill, $options: "i" } }, { expertise: { $regex: skill, $options: "i" } }];
    res.json(await User.find(filter).select("-password").limit(50));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
}

// Messaging contacts are role-aware: students can contact mentors, and mentors can contact students.
export async function listMessageContacts(req, res) {
  try {
    if (!["student", "mentor"].includes(req.user.role)) {
      return res.status(403).json({ message: "Messaging contacts are available to students and mentors only." });
    }
    const role = req.user.role === "student" ? "mentor" : "student";
    const contacts = await User.find({ role, _id: { $ne: req.user._id } })
      .select("name email role avatar jobTitle company verified")
      .sort({ name: 1 })
      .limit(100);
    res.json(contacts);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
}

export async function getMentor(req, res) {
  try {
    const user = await User.findOne({ _id: req.params.id, role: "mentor" }).select("-password");
    if (!user) return res.status(404).json({ message: "Mentor not found" });
    res.json(user);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
}
