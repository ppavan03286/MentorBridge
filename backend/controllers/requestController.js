import mongoose from "mongoose";
import MentorshipRequest from "../models/MentorshipRequest.js";
import User from "../models/User.js";

export async function createRequest(req,res) {
  try {
    const {mentor,goal,message}=req.body;
    if(!mongoose.isValidObjectId(mentor)) return res.status(400).json({message:"Select a valid mentor."});
    const mentorUser=await User.findOne({_id:mentor,role:"mentor"});
    if(!mentorUser) return res.status(404).json({message:"Mentor not found."});
    const exists=await MentorshipRequest.findOne({student:req.user._id,mentor,status:{$in:["pending","accepted"]}});
    if(exists) return res.status(409).json({message:"You already have an active request with this mentor."});
    const request=await MentorshipRequest.create({student:req.user._id,mentor,goal,message,status:"pending"});
    res.status(201).json(await request.populate([{path:"mentor",select:"name email role"},{path:"student",select:"name email role"}]));
  } catch(e) { res.status(500).json({message:e.message||"Request could not be created."}); }
}
export async function myRequests(req,res) {
  const filter=req.user.role==="mentor"?{mentor:req.user._id}:{student:req.user._id};
  res.json(await MentorshipRequest.find(filter).populate("student mentor","name email jobTitle company skills").sort("-createdAt"));
}
export async function updateRequest(req,res) {
  try {
    const allowed=["accepted","rejected","completed"];
    const {status}=req.body;
    if(!allowed.includes(status)) return res.status(400).json({message:"Status must be accepted, rejected or completed."});
    if(!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({message:"Invalid request id."});
    const request=await MentorshipRequest.findById(req.params.id);
    if(!request) return res.status(404).json({message:"Request not found."});
    if(String(request.mentor)!==String(req.user._id)) return res.status(403).json({message:"You can update only requests sent to you."});
    if(request.status==="rejected"||request.status==="completed") return res.status(409).json({message:"This request is already closed."});
    if(request.status==="pending"&&status==="completed") return res.status(400).json({message:"Accept the request before completing it."});
    request.status=status;
    await request.save();
    await request.populate([{path:"student",select:"name email role"},{path:"mentor",select:"name email role"}]);
    res.json(request);
  } catch(e) { res.status(500).json({message:e.message||"Could not update request."}); }
}
