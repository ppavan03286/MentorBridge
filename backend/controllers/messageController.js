import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";

export async function sendMessage(req,res) {
  try {
    const receiverId=req.body.receiver, text=typeof req.body.text==="string"?req.body.text.trim():"";
    if(!mongoose.isValidObjectId(receiverId)) return res.status(400).json({message:"A valid receiver is required."});
    if(!text) return res.status(400).json({message:"Message text cannot be empty."});
    if(text.length>5000) return res.status(400).json({message:"Messages must be 5,000 characters or fewer."});
    if(String(req.user._id)===String(receiverId)) return res.status(400).json({message:"You cannot message yourself."});
    if(!["student","mentor"].includes(req.user.role)) return res.status(403).json({message:"Only students and mentors can send messages."});
    const receiver=await User.findById(receiverId).select("_id role emailVerified");
    if(!receiver||!["student","mentor"].includes(receiver.role)||receiver.role===req.user.role) return res.status(404).json({message:"Recipient not found."});
    const message=await Message.create({sender:req.user._id,receiver:receiver._id,text});
    const populated=await message.populate([{path:"sender",select:"name email role"},{path:"receiver",select:"name email role"}]);
    const io=req.app.get("io");
    if(io) io.to(`user:${String(receiver._id)}`).emit("message:new",populated);
    res.status(201).json(populated);
  } catch(e) { res.status(500).json({message:e.message||"Message could not be sent."}); }
}
export async function conversation(req,res) {
  try {
    const otherId=req.params.userId;
    if(!mongoose.isValidObjectId(otherId)) return res.status(400).json({message:"Invalid conversation user."});
    const other=await User.findById(otherId).select("_id role");
    if(!other||!["student","mentor"].includes(req.user.role)||other.role===req.user.role) return res.status(404).json({message:"Conversation user not found."});
    const messages=await Message.find({$or:[{sender:req.user._id,receiver:otherId},{sender:otherId,receiver:req.user._id}]})
      .populate("sender","name email role").populate("receiver","name email role").sort({createdAt:1});
    await Message.updateMany({sender:otherId,receiver:req.user._id,read:false},{$set:{read:true}});
    res.json(messages);
  } catch(e) { res.status(500).json({message:e.message||"Could not load conversation."}); }
}
