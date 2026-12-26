"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {api,saveAuth} from "../../lib/api";
export default function Login(){
 const r=useRouter();const [form,setForm]=useState({email:"",password:""});const [error,setError]=useState("");const [loading,setLoading]=useState(false);
 async function submit(e:any){e.preventDefault();setLoading(true);setError("");try{const d=await api("/auth/login",{method:"POST",body:JSON.stringify(form)});saveAuth(d);r.push(d.user.role==="admin"?"/admin":d.user.role==="mentor"?"/mentor":"/student")}catch(e:any){setError(e.message)}finally{setLoading(false)}}
 return <main className="authShell"><div className="authCard"><div className="authMark">MB</div><span className="eyebrow">WELCOME BACK</span><h1>Sign in to MentorBridge</h1><p className="muted">Continue learning, mentoring and connecting.</p>{error&&<div className="error" role="alert">{error}</div>}<form onSubmit={submit}><label className="label">Email address</label><input className="input" type="email" required autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/><div className="passwordLabel"><label className="label">Password</label><Link href="/forgot-password">Forgot password?</Link></div><input className="input" type="password" required autoComplete="current-password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><button className="btn authButton" disabled={loading}>{loading?"Signing in…":"Sign in"}</button></form><p className="muted authFoot">New to MentorBridge? <Link href="/register">Create an account</Link></p><p className="securityNote"> <span>●</span> Email verification is required for every account.</p></div></main>
}
