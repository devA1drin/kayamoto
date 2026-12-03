"use client";
import { T, translate, useLanguage } from "@/components/features/LanguageProvider";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { safeNext } from "@/lib/auth-paths";
import { browserAuthStorage, rememberAuthReturn, readAuthReturn, clearAuthReturn } from "@/lib/auth-return";
import { validUsername } from "@/lib/features";
import UsernameField from "./UsernameField";
import ProfileEditor from "./ProfileEditor";
import { useAccount } from "./AccountProvider";
import { getSupabase } from "@/lib/supabase";
import { useStoredState } from "@/lib/store";
import { scopeKey } from "@/lib/sync";
import { authErrorMessage } from "@/lib/auth-feedback";
import EmailLinkNotice from "./EmailLinkNotice";
import styles from "./account.module.css";

function subscribeReturn(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}
function rememberedReturn() { try { return readAuthReturn(browserAuthStorage()); } catch { return null; } }

export default function AccountPanel() {
  const {lang}=useLanguage();
  const account=useAccount(); const state=useStoredState();
  const search=useSearchParams(); const remembered=useSyncExternalStore(subscribeReturn,rememberedReturn,()=>null); const next=safeNext(search.get("next")??remembered);
  const [username,setUsername]=useState("");
  useEffect(()=>{if(account.user&&account.username&&!account.mergePending&&(search.has("next")||remembered)){clearAuthReturn(browserAuthStorage());window.location.assign(next);}},[account.user,account.username,account.mergePending,search,next,remembered]);
  const [mode,setMode]=useState<"login"|"signup"|"magic">("login");
  const [email,setEmail]=useState("");const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
  const [pending,setPending]=useState<{ email: string; kind: "signup" | "magic" } | null>(null);
  const emailInput=useRef<HTMLInputElement>(null);
  const callbackNotice=useRef<HTMLElement>(null);
  useEffect(() => { if (account.confirmation) callbackNotice.current?.focus(); }, [account.confirmation, account.user?.id]);
  async function authenticate(event: FormEvent) {
    event.preventDefault(); const client=getSupabase(); if(!client) return;
    setBusy(true); setMessage("");
    try {
      const redirect=`${window.location.origin}/account`;
      if(mode==="signup"){if(!validUsername(username))throw new Error("Choose a valid username.");const available=await client.rpc("username_available",{p_name:username.toLowerCase()});if(available.error||!available.data){setMessage("That username is unavailable. Please choose another.");return;}}
      rememberAuthReturn(browserAuthStorage(),next);
      const address=email.trim();
      const result=mode==="signup" ? await client.auth.signUp({email:address,password,options:{emailRedirectTo:redirect,data:{username:username.toLowerCase()}}}) : mode==="magic" ? await client.auth.signInWithOtp({email:address,options:{emailRedirectTo:redirect,shouldCreateUser:false}}) : await client.auth.signInWithPassword({email:address,password});
      if(result.error) throw result.error;
      setPassword("");
      if (mode === "magic" || (mode === "signup" && !result.data.session)) setPending({ email: address, kind: mode });
      else setMessage("Signed in. Your study account is ready.");
    } catch(error) { setMessage(authErrorMessage(error, mode === "login" ? "signin" : "send")); } finally { setBusy(false); }
  }
  async function signOut() { setBusy(true); try { await account.syncNow(); const r=await getSupabase()?.auth.signOut(); if(r?.error) throw r.error; } catch(e) { setMessage(authErrorMessage(e, "signout")); } finally { setBusy(false); } }
  async function removeAccount() {
    if(!account.user || !window.confirm(translate("Permanently delete this account and ALL its cloud progress/code? Guest data is kept separately. This cannot be undone.",lang))) return;
    setBusy(true);
    try {
      const client=getSupabase()!;
      const {error}=await client.rpc("delete_my_account"); if(error) throw error;
      window.localStorage.removeItem(scopeKey(account.user.id));
      window.localStorage.removeItem(`${scopeKey(account.user.id)}:sync-base`);
      window.localStorage.removeItem(`kaya:merge-choice:${account.user.id}`);
      await client.auth.signOut({scope:"local"}); setMessage("Account and cloud data deleted.");
    } catch(e) {setMessage(authErrorMessage(e, "delete"));} finally {setBusy(false);}
  }
  return <div className={styles.panel}>
    {!account.user&&(search.has("next")||remembered)&&<section className="feature-card"><p className="control"><T text="YOUR STUDY ACCOUNT"/></p><h2><T text="Sign up to start your exam"/></h2><p><T text="Create an account or sign in to answer questions and keep your study progress. Lessons, news and exam-day guides remain open to everyone. We’ll return you to your requested page after sign-in."/></p></section>}
    <p className="control" role="status">{account.status}</p>
    {search.get("service")==="unavailable"&&!account.user&&<div className={styles.notice} role="alert"><h2><T text="Sign-in service unreachable"/></h2><p><T text="The study-account service is not reachable right now. Lessons still work; please try signing in again in a few minutes."/></p></div>}
    {message && <p className={styles.notice} role="status"><T text={message}/></p>}
    {account.confirmation && (account.confirmation.state === "error" || account.user) && <section ref={callbackNotice} role="status" tabIndex={-1} className={`${styles.notice} ${styles.emailNotice}`} aria-labelledby="callback-notice-heading"><p className="control"><T text="ACCOUNT FILE · EMAIL CHECK"/></p><h2 id="callback-notice-heading"><T text={account.confirmation.state === "confirmed" ? "Email confirmed, you're signed in" : "We couldn't open that email link"}/></h2><p><T text={account.confirmation.state === "confirmed" ? "Your study account is ready. Kaya mo ’to!" : account.confirmation.message}/></p></section>}
    {!account.configured && <div className={styles.notice}><h2><T text="Account connection pending"/></h2><p><T text="Public lessons remain open. Sign-in is temporarily unavailable; practice and code runs stay locked. Please try again later."/></p></div>}
    {account.user ? <>
      <h2><T text="Your account file"/></h2><ProfileEditor/><p><T text="Your private account cache is separate from other accounts on this device. Existing guest work is preserved until you choose whether to merge it."/></p>
      {account.mergePending && <div className={styles.notice}><h3><T text="Bring your guest work along?"/></h3><p><T text="Merge this browser’s guest attempts, bookmarks, checklists and code into this account. Matching attempt IDs are deduplicated; the newest code draft wins."/></p><div className={styles.actions}><button className="btn btn--primary" onClick={()=>account.chooseMerge(true)}><T text="Merge guest progress"/></button><button className="btn" onClick={()=>account.chooseMerge(false)}><T text="Keep guest work separate"/></button></div></div>}
      <div className={styles.actions}><button className="btn" disabled={busy} onClick={()=>void account.syncNow()}><T text="Sync now"/></button><button className="btn" disabled={busy} onClick={signOut}><T text="Sign out"/></button></div>
    </> : pending ? <EmailLinkNotice email={pending.email} kind={pending.kind} next={next} onDifferentEmail={() => {
      setPending(null); setEmail(""); setMessage("");
      window.requestAnimationFrame(() => emailInput.current?.focus());
    }} /> : <form onSubmit={authenticate} className={styles.form}>
      <h2><T text={mode==="login" ? "Sign in" : mode==="signup" ? "Open a study account" : "Email me a magic link"}/></h2>
      <fieldset disabled={!account.configured || busy}><legend><T text="Email sign-in"/></legend>
        {mode==="signup"&&<UsernameField value={username} onChange={setUsername}/>}
        <label><T text="Email"/><input ref={emailInput} type="email" autoComplete="email" value={email} required onChange={e=>setEmail(e.target.value)} /></label>
        {mode!=="magic" && <label><T text="Password"/><input type="password" autoComplete={mode==="signup" ? "new-password" : "current-password"} minLength={8} value={password} required onChange={e=>setPassword(e.target.value)} /></label>}
        <button className="btn btn--primary" type="submit"><T text={busy ? "Working…" : mode==="magic" ? "Send magic link" : mode==="signup" ? "Create account" : "Sign in"}/></button>
      </fieldset>
      <div className={styles.actions}><button className="btn btn--quiet" type="button" disabled={busy} onClick={()=>setMode("login")}><T text="Sign in"/></button><button className="btn btn--quiet" type="button" disabled={busy} onClick={()=>setMode("signup")}><T text="Create account"/></button><button className="btn btn--quiet" type="button" disabled={busy} onClick={()=>setMode("magic")}><T text="Use magic link"/></button></div>
      <p className="muted"><T text="Sign-in is required for practice, mocks, daily answers, history and code runs. Public lessons and question previews need no account. Google login is not enabled: it requires separately configured OAuth credentials. Account email delivery depends on Supabase confirmation and SMTP settings."/></p>
    </form>}
    <dl className={styles.summary}><div><dt><T text="Completed sets"/></dt><dd>{state.sessions.filter(s=>s.submittedAt!==null && s.kind!=="mock").length}</dd></div><div><dt><T text="Full mock attempts"/></dt><dd>{state.sessions.filter(s=>s.submittedAt!==null && s.kind==="mock").length}</dd></div><div><dt><T text="Questions answered"/></dt><dd>{new Set(state.sessions.flatMap(s=>s.questionIds.filter((_,i)=>s.answers[i]!==null))).size}</dd></div><div><dt><T text="Code drafts / sample passes"/></dt><dd>{Object.keys(state.codeDrafts).length}<T text=" / "/>{Object.values(state.codeDrafts).filter(d=>d.passed).length}</dd></div></dl>
    <p><T text="Sample passes are self-service practice results, not verified examination grades. "/><Link href="/history"><T text="View attempt history"/></Link><T text=" · "/><Link href="/hands-on"><T text="Open the DICT workbench"/></Link></p>
    {account.user && <section className={styles.danger}><h2><T text="Delete account and data"/></h2><p><T text="Permanently removes the account, cloud attempts, question progress, saved code, active sessions and this device’s account cache. Guest data stays separate."/></p><button className="btn" disabled={busy} onClick={removeAccount}><T text="Delete my account and cloud data"/></button></section>}
  </div>;
}
