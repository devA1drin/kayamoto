import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
export async function serverAccount(){const jar=await cookies();const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return null;const client=createServerClient(url,key,{cookies:{getAll:()=>jar.getAll(),setAll:values=>{try{values.forEach(({name,value,options})=>jar.set(name,value,options));}catch{/* Proxy writes refreshed cookies. */}}}});try{const {data,error}=await client.auth.getUser();return !error&&data.user?{client,user:data.user}:null;}catch{return null;}}
export function sameOrigin(request:Request){return request.headers.get("origin")===new URL(request.url).origin;}
