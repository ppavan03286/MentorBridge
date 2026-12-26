"use client";
import {useState} from "react";
import Link from "next/link";
import {api} from "../../lib/api";
export default function ForgotPassword(){
 const [email,setEmail]=useState(""),[otp,setOtp]=useState(""),[password,setPassword]=useState(""),[sent,setSent]=useState(false),[done,setDone]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function send(e:any){e.preventDefault();setError("");try{const d=await api("/auth/forgot-password",{method:"POST",body:JSON.stringify({email})});setNotice(d.message);setSent(true)}catch(x:any){setError(x.message)}}
 async function reset(e:any){e.preventDefault();setError("");try{const d=await api("/auth/reset-password",{method:"POST",body:JSON.stringify({email,otp,password})});setNotice(d.message);setDone(true)}catch(x:any){setError(x.message)}}
 return <main className="authShell"><div className="authCard"><div className="authMark">MB</div><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Forgot password?</h1><p className="muted">We’ll send a one-time code to your registered email address.</p>{error&&<div className="error">{error}</div>}{notice&&<div className="notice">{notice}</div>}{!sent?<form onSubmit={send}><label className="label">Registered email</label><input className="input" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/><button className="btn authButton">Send OTP</button></form>:!done?<form onSubmit={reset}><label className="label">6-digit OTP</label><input className="input otpInput" required maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))}/><label className="label" style={{marginTop:15}}>New password</label><input className="input" type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/><button className="btn authButton">Reset password</button></form>:null}<p className="muted authFoot"><Link href="/login">Return to login</Link></p></div></main>
}
