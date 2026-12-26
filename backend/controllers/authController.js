import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../models/User.js";
import { signToken } from "../utils/token.js";
import { sendOtpEmail } from "../utils/mailer.js";

const safe = u => ({ id:u._id, name:u.name, email:u.email, role:u.role, avatar:u.avatar, skills:u.skills, careerGoal:u.careerGoal, education:u.education, company:u.company, jobTitle:u.jobTitle, experience:u.experience, expertise:u.expertise, bio:u.bio, verified:u.verified, emailVerified:u.emailVerified });
const makeOtp = () => String(crypto.randomInt(100000, 1000000));
const hashOtp = otp => crypto.createHash("sha256").update(otp).digest("hex");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function issueOtp(user, purpose) {
  const otp = makeOtp();
  user.otpHash = hashOtp(otp);
  user.otpPurpose = purpose;
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.otpAttempts = 0;
  await user.save();
  await sendOtpEmail({ to:user.email, name:user.name, otp, purpose });
}

export async function register(req,res) {
  try {
    const {name,email,password,role="student",skills=[],careerGoal="",education=""}=req.body;
    const normalizedEmail=typeof email==="string"?email.trim().toLowerCase():"";
    if(!name?.trim()||!emailPattern.test(normalizedEmail)||typeof password!=="string"||password.length<8)
      return res.status(400).json({message:"Enter your name, a valid email address and a password with at least 8 characters."});
    if(!["student","mentor"].includes(role)) return res.status(400).json({message:"Choose student or mentor."});
    if(await User.findOne({email:normalizedEmail})) return res.status(409).json({message:"Email already registered. Please sign in or reset your password."});
    const user=await User.create({name:name.trim(),email:normalizedEmail,password:await bcrypt.hash(password,12),role,skills,careerGoal,education,emailVerified:false});
    try { await issueOtp(user,"verify"); }
    catch(mailError) { await User.deleteOne({_id:user._id}); throw mailError; }
    res.status(201).json({message:"A 6-digit verification code has been sent to your email.",email:user.email,requiresVerification:true});
  } catch(e) { res.status(500).json({message:e.message || "Registration failed."}); }
}

export async function verifyEmail(req,res) {
  try {
    const email=String(req.body.email||"").trim().toLowerCase(), otp=String(req.body.otp||"").trim();
    const user=await User.findOne({email});
    if(!user) return res.status(404).json({message:"Account not found."});
    if(user.emailVerified) return res.status(400).json({message:"Email is already verified. Please sign in."});
    if(user.otpPurpose!=="verify"||!user.otpExpiresAt||user.otpExpiresAt<Date.now()) return res.status(400).json({message:"Code expired. Request a new code."});
    if(user.otpAttempts>=5) return res.status(429).json({message:"Too many incorrect attempts. Request a new code."});
    if(user.otpHash!==hashOtp(otp)) { user.otpAttempts+=1; await user.save(); return res.status(400).json({message:"Incorrect verification code."}); }
    user.emailVerified=true; user.otpHash=undefined; user.otpPurpose=undefined; user.otpExpiresAt=undefined; user.otpAttempts=0; await user.save();
    res.json({message:"Email verified successfully. You can now sign in."});
  } catch(e) { res.status(500).json({message:e.message}); }
}

export async function resendVerification(req,res) {
  try {
    const email=String(req.body.email||"").trim().toLowerCase();
    const user=await User.findOne({email});
    if(!user) return res.status(404).json({message:"Account not found."});
    if(user.emailVerified) return res.status(400).json({message:"Email is already verified."});
    await issueOtp(user,"verify");
    res.json({message:"A new verification code has been sent."});
  } catch(e) { res.status(500).json({message:e.message}); }
}

export async function forgotPassword(req,res) {
  try {
    const email=String(req.body.email||"").trim().toLowerCase();
    if(!emailPattern.test(email)) return res.status(400).json({message:"Enter a valid email address."});
    const user=await User.findOne({email});
    if(!user) return res.status(404).json({message:"No account exists with this email."});
    if(!user.emailVerified) return res.status(403).json({message:"Verify your email before resetting the password."});
    await issueOtp(user,"reset");
    res.json({message:"Password reset code sent to your registered email."});
  } catch(e) { res.status(500).json({message:e.message}); }
}

export async function resetPassword(req,res) {
  try {
    const email=String(req.body.email||"").trim().toLowerCase(), otp=String(req.body.otp||"").trim(), password=req.body.password;
    if(typeof password!=="string"||password.length<8) return res.status(400).json({message:"New password must contain at least 8 characters."});
    const user=await User.findOne({email});
    if(!user) return res.status(404).json({message:"Account not found."});
    if(user.otpPurpose!=="reset"||!user.otpExpiresAt||user.otpExpiresAt<Date.now()) return res.status(400).json({message:"Code expired. Request a new code."});
    if(user.otpAttempts>=5) return res.status(429).json({message:"Too many incorrect attempts. Request a new code."});
    if(user.otpHash!==hashOtp(otp)) { user.otpAttempts+=1; await user.save(); return res.status(400).json({message:"Incorrect reset code."}); }
    user.password=await bcrypt.hash(password,12); user.otpHash=undefined; user.otpPurpose=undefined; user.otpExpiresAt=undefined; user.otpAttempts=0; await user.save();
    res.json({message:"Password reset successfully. Please sign in."});
  } catch(e) { res.status(500).json({message:e.message}); }
}

export async function login(req,res) {
  try {
    const email=typeof req.body.email==="string"?req.body.email.trim().toLowerCase():"";
    const {password}=req.body;
    if(!emailPattern.test(email)||typeof password!=="string"||!password) return res.status(400).json({message:"Enter a valid email and password."});
    const user=await User.findOne({email});
    if(!user||!(await bcrypt.compare(password,user.password))) return res.status(401).json({message:"Invalid email or password."});
    if(!user.emailVerified) return res.status(403).json({message:"Please verify your email using the OTP sent to your inbox before signing in."});
    res.json({token:signToken(user),user:safe(user)});
  } catch(e) { res.status(500).json({message:e.message}); }
}
