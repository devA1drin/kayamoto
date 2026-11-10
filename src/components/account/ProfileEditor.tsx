"use client";
import { T } from "@/components/features/LanguageProvider";

import { useState } from "react";
import { useAccount } from "./AccountProvider";
import UsernameField from "./UsernameField";
import { getSupabase } from "@/lib/supabase";
import { validUsername } from "@/lib/features";
export default function ProfileEditor(){const {user,username,refreshProfile}=useAccount();const [value,setValue]=useState("");const [message,setMessage]=useState("");if(!user)return null;if(username)return <p><T text="Signed in as "/><strong><T text="@"/>{username}</strong></p>;return <section className="feature-card"><h2><T text="Choose your username"/></h2><p><T text="Your existing account is safe. Choose a unique username once; your email is never shown on the leaderboard."/></p><form onSubmit={async e=>{e.preventDefault();if(!validUsername(value)){setMessage("Please choose a valid, respectful username.");return;}const {error}=await getSupabase()!.from("profiles").upsert({id:user.id,username:value.toLowerCase()});if(error)setMessage("That username is unavailable. Please choose another.");else await refreshProfile();}}><UsernameField value={value} onChange={setValue}/><button className="btn btn--primary"><T text="Save username"/></button><p role="status"><T text={message}/></p></form></section>;}
