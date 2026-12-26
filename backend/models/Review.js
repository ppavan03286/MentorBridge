import mongoose from "mongoose";
const schema=new mongoose.Schema({student:{type:mongoose.Schema.Types.ObjectId,ref:"User"},mentor:{type:mongoose.Schema.Types.ObjectId,ref:"User"},rating:{type:Number,min:1,max:5,required:true},comment:String},{timestamps:true});
export default mongoose.model("Review",schema);
