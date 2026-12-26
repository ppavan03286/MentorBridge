import Review from "../models/Review.js";
export async function createReview(req,res){try{const r=await Review.create({student:req.user._id,mentor:req.body.mentor,rating:req.body.rating,comment:req.body.comment});res.status(201).json(r);}catch(e){res.status(500).json({message:e.message});}}
export async function mentorReviews(req,res){res.json(await Review.find({mentor:req.params.id}).populate("student","name").sort("-createdAt"));}
