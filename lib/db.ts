import mongoose from 'mongoose';
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Please set MONGODB_URI in .env.local');
let cached = (global as typeof globalThis & {mongoose?: {conn:any; promise:any}}).mongoose;
if (!cached) cached = (global as typeof globalThis & {mongoose?: {conn:any; promise:any}}).mongoose = {conn:null,promise:null};
export async function connectDB(){ if(cached!.conn) return cached!.conn; if(!cached!.promise) cached!.promise=mongoose.connect(uri!).then(m=>m); cached!.conn=await cached!.promise; return cached!.conn; }
