import Resource from "../models/Resource.js";
export async function createResource(req,res){try{const r=await Resource.create({...req.body,mentor:req.user._id});res.status(201).json(r);}catch(e){res.status(500).json({message:e.message});}}
export async function listResources(req,res){res.json(await Resource.find().populate("mentor","name company jobTitle").sort("-createdAt"));}
