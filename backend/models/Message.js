import mongoose from "mongoose";
const schema=new mongoose.Schema({sender:{type:mongoose.Schema.Types.ObjectId,ref:"User"},receiver:{type:mongoose.Schema.Types.ObjectId,ref:"User"},text:{type:String,required:true},read:{type:Boolean,default:false}},{timestamps:true});
export default mongoose.model("Message",schema);
