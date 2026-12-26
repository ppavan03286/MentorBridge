const API=process.env.NEXT_PUBLIC_API_URL||"http://localhost:5000/api";
export function getToken(){if(typeof window==="undefined")return null;return localStorage.getItem("mentorbridge_token")}
export function getUser(){if(typeof window==="undefined")return null;try{return JSON.parse(localStorage.getItem("mentorbridge_user")||"null")}catch{return null}}
export function saveAuth(data:any){localStorage.setItem("mentorbridge_token",data.token);localStorage.setItem("mentorbridge_user",JSON.stringify(data.user))}
export function logout(){localStorage.removeItem("mentorbridge_token");localStorage.removeItem("mentorbridge_user")}
export async function api(path:string,options:any={}){const token=getToken();const headers={"Content-Type":"application/json",...(options.headers||{}),...(token?{Authorization:`Bearer ${token}`}:{})};const res=await fetch(`${API}${path}`,{...options,headers,cache:"no-store"});const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.message||"Request failed");return data}
