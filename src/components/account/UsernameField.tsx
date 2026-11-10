"use client";
import { T } from "@/components/features/LanguageProvider";

import { useEffect,useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { validUsername } from "@/lib/features";
export default function UsernameField({value,onChange}:{value:string;onChange:(s:string)=>void}){const [status,setStatus]=useState("");useEffect(()=>{let active=true;const timer=setTimeout(async()=>{if(!validUsername(value)){if(active)setStatus(value?"Use 3–20 letters, numbers, underscore or dot. Please choose a respectful name.":"");return;}if(active)setStatus("Checking availability…");const result=await getSupabase()?.rpc("username_available",{p_name:value.toLowerCase()});if(active)setStatus(result?.error?"Availability check unavailable. Please retry.":result?.data?"Available":"Taken — please choose another username.");},350);return()=>{active=false;clearTimeout(timer);};},[value]);return <label><T text="Username"/><input name="username" autoComplete="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_.]{3,20}" value={value} onChange={e=>onChange(e.target.value)} aria-describedby="username-status"/><small id="username-status" role="status"><T text={status||"3–20 letters, numbers, underscore or dot. Not your email."}/></small></label>;}
