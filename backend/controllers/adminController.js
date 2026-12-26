import User from "../models/User.js";import MentorshipRequest from "../models/MentorshipRequest.js";import Session from "../models/Session.js";
export async function stats(req,res){const [students,mentors,requests,sessions]=await Promise.all([User.countDocuments({role:"student"}),User.countDocuments({role:"mentor"}),MentorshipRequest.countDocuments(),Session.countDocuments()]);res.json({students,mentors,requests,sessions});}
export async function users(req,res){res.json(await User.find().select("-password").sort("-createdAt"));}
export async function verifyMentor(req,res){const u=await User.findOneAndUpdate({_id:req.params.id,role:"mentor"},{verified:true},{new:true}).select("-password");res.json(u);}
