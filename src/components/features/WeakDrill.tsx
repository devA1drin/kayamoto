"use client";
import { T } from "@/components/features/LanguageProvider";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStoredState } from "@/lib/store";
import { weakTopics,weakQuestionIds } from "@/lib/features";
import { startSession } from "@/lib/session-actions";
import { resolveQuestion } from "@/lib/bank";
import { useAccount } from "@/components/account/AccountProvider";
import { useState } from "react";
export default function WeakDrill({compact=false}:{compact?:boolean}){const state=useStoredState();const {user}=useAccount();const router=useRouter();const [message,setMessage]=useState("");const weak=weakTopics(state.sessions);async function start(){if(!user){router.push("/account?next=%2Fdrill");return;}try{const r=await fetch("/api/auth/check",{cache:"no-store"});if(!r.ok){router.push("/account?next=%2Fdrill");return;}}catch{setMessage("Reconnect to start a new drill. Saved lessons remain available offline.");return;}const ids=weakQuestionIds(state.sessions);if(!ids.length)return;const subjects=[...new Set(ids.map(id=>resolveQuestion(id)!.subject))];const id=startSession({label:"Weak-topic drill",track:"mixed",subjects,questionIds:ids,timeLimitSec:null,study:true});router.push(`/session/${id}`);}
return <section className="feature-card"><p className="control"><T text="PERSONAL STUDY FILE"/></p><h2><T text="Drill my weak topics"/></h2><p><T text="Build a focused set from your lowest-scoring subtopics across completed sets and mocks. Unanswered items count as missed."/></p>{user&&weak.length?<><p>{weak.slice(0,3).map(w=>`${w.skill}: ${w.correct}/${w.total}`).join(" · ")}</p><button className="btn btn--primary" onClick={start}><T text="Drill my weak topics"/></button></>:user?<p><T text="Complete a practice set or mock first. Your weak topics will appear here."/></p>:<Link className="btn" href="/account?next=%2Fdrill"><T text="Sign up to start your drill"/></Link>}{!compact&&<p className="muted"><T text="The lowest accuracy comes first; ties prioritize topics with more attempted items. This is study guidance, not a diagnosis of exam readiness."/></p>}<p role="status"><T text={message}/></p></section>;}
