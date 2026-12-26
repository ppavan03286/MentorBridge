import mongoose from "mongoose";
const schema=new mongoose.Schema({mentor:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},title:{type:String,required:true},description:String,url:String,type:{type:String,default:"article"},skills:[String]},{timestamps:true});
export default mongoose.model("Resource",schema);
