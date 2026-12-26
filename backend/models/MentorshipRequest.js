import mongoose from "mongoose";
const schema=new mongoose.Schema({student:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},mentor:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},message:String,goal:String,status:{type:String,enum:["pending","accepted","rejected","completed"],default:"pending"}},{timestamps:true});
export default mongoose.model("MentorshipRequest",schema);
