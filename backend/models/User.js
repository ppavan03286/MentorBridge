import mongoose from "mongoose";
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true},email:{type:String,required:true,unique:true,lowercase:true,trim:true},password:{type:String,required:true},role:{type:String,enum:["student","mentor","admin"],default:"student"},avatar:String,phone:String,location:String,bio:String,skills:[String],careerGoal:String,education:String,company:String,jobTitle:String,experience:{type:Number,default:0},expertise:[String],availability:[String],verified:{type:Boolean,default:false},emailVerified:{type:Boolean,default:false},otpHash:String,otpPurpose:{type:String,enum:["verify","reset"]},otpExpiresAt:Date,otpAttempts:{type:Number,default:0}
},{timestamps:true});
export default mongoose.model("User",schema);
