"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAccount } from "./AccountProvider";
import { getSupabase } from "@/lib/supabase";
import { useStoredState } from "@/lib/store";
import { scopeKey } from "@/lib/sync";
import { authErrorMessage } from "@/lib/auth-feedback";
import EmailLinkNotice from "./EmailLinkNotice";
import styles from "./account.module.css";

export default function AccountPanel() {
  const account=useAccount(); const state=useStoredState();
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
      const address=email.trim();
      const result=mode==="signup" ? await client.auth.signUp({email:address,password,options:{emailRedirectTo:redirect}}) : mode==="magic" ? await client.auth.signInWithOtp({email:address,options:{emailRedirectTo:redirect}}) : await client.auth.signInWithPassword({email:address,password});
      if(result.error) throw result.error;
      setPassword("");
      if (mode === "magic" || (mode === "signup" && !result.data.session)) setPending({ email: address, kind: mode });
      else setMessage("Signed in. Your study account is ready.");
    } catch(error) { setMessage(authErrorMessage(error, mode === "login" ? "signin" : "send")); } finally { setBusy(false); }
  }
  async function signOut() { setBusy(true); try { await account.syncNow(); const r=await getSupabase()?.auth.signOut(); if(r?.error) throw r.error; } catch(e) { setMessage(authErrorMessage(e, "signout")); } finally { setBusy(false); } }
  async function removeAccount() {
    if(!account.user || !window.confirm("Permanently delete this account and ALL its cloud progress/code? Guest data is kept separately. This cannot be undone.")) return;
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
    <p className="control" role="status">{account.status}</p>
    {message && <p className={styles.notice} role="status">{message}</p>}
    {account.confirmation && (account.confirmation.state === "error" || account.user) && <section ref={callbackNotice} role="status" tabIndex={-1} className={`${styles.notice} ${styles.emailNotice}`} aria-labelledby="callback-notice-heading"><p className="control">ACCOUNT FILE · EMAIL CHECK</p><h2 id="callback-notice-heading">{account.confirmation.state === "confirmed" ? "Email confirmed, you're signed in" : "We couldn't open that email link"}</h2><p>{account.confirmation.state === "confirmed" ? "Your study account is ready. Kaya mo ’to!" : account.confirmation.message}</p></section>}
    {!account.configured && <div className={styles.notice}><h2>Account connection pending</h2><p>Guest review and the code workbench work now. Cloud sign-in will be enabled after the site owner chooses the Supabase organization and the free project is connected. No progress has been uploaded.</p></div>}
    {account.user ? <>
      <h2>Your account file</h2><p>Signed in as {account.user.email}. Your account cache is separate from guest mode and other accounts on this device.</p>
      {account.mergePending && <div className={styles.notice}><h3>Bring your guest work along?</h3><p>Merge this browser’s guest attempts, bookmarks, checklists and code into this account. Matching attempt IDs are deduplicated; the newest code draft wins.</p><div className={styles.actions}><button className="btn btn--primary" onClick={()=>account.chooseMerge(true)}>Merge guest progress</button><button className="btn" onClick={()=>account.chooseMerge(false)}>Keep guest work separate</button></div></div>}
      <div className={styles.actions}><button className="btn" disabled={busy} onClick={()=>void account.syncNow()}>Sync now</button><button className="btn" disabled={busy} onClick={signOut}>Sign out</button></div>
    </> : pending ? <EmailLinkNotice email={pending.email} kind={pending.kind} onDifferentEmail={() => {
      setPending(null); setEmail(""); setMessage("");
      window.requestAnimationFrame(() => emailInput.current?.focus());
    }} /> : <form onSubmit={authenticate} className={styles.form}>
      <h2>{mode==="login" ? "Sign in" : mode==="signup" ? "Open a study account" : "Email me a magic link"}</h2>
      <fieldset disabled={!account.configured || busy}><legend>Email sign-in</legend>
        <label>Email<input ref={emailInput} type="email" autoComplete="email" value={email} required onChange={e=>setEmail(e.target.value)} /></label>
        {mode!=="magic" && <label>Password<input type="password" autoComplete={mode==="signup" ? "new-password" : "current-password"} minLength={8} value={password} required onChange={e=>setPassword(e.target.value)} /></label>}
        <button className="btn btn--primary" type="submit">{busy ? "Working…" : mode==="magic" ? "Send magic link" : mode==="signup" ? "Create account" : "Sign in"}</button>
      </fieldset>
      <div className={styles.actions}><button className="btn btn--quiet" type="button" disabled={busy} onClick={()=>setMode("login")}>Sign in</button><button className="btn btn--quiet" type="button" disabled={busy} onClick={()=>setMode("signup")}>Create account</button><button className="btn btn--quiet" type="button" disabled={busy} onClick={()=>setMode("magic")}>Use magic link</button></div>
      <p className="muted">Guest mode needs no account. Google login is not enabled: it requires separately configured OAuth credentials. Account email delivery depends on Supabase confirmation and SMTP settings.</p>
    </form>}
    <dl className={styles.summary}><div><dt>Completed sets</dt><dd>{state.sessions.filter(s=>s.submittedAt!==null && s.kind!=="mock").length}</dd></div><div><dt>Full mock attempts</dt><dd>{state.sessions.filter(s=>s.submittedAt!==null && s.kind==="mock").length}</dd></div><div><dt>Questions answered</dt><dd>{new Set(state.sessions.flatMap(s=>s.questionIds.filter((_,i)=>s.answers[i]!==null))).size}</dd></div><div><dt>Code drafts / sample passes</dt><dd>{Object.keys(state.codeDrafts).length} / {Object.values(state.codeDrafts).filter(d=>d.passed).length}</dd></div></dl>
    <p>Sample passes are self-service practice results, not verified examination grades. <Link href="/history">View attempt history</Link> · <Link href="/hands-on">Open the DICT workbench</Link></p>
    {account.user && <section className={styles.danger}><h2>Delete account and data</h2><p>Permanently removes the account, cloud attempts, question progress, saved code, active sessions and this device’s account cache. Guest data stays separate.</p><button className="btn" disabled={busy} onClick={removeAccount}>Delete my account and cloud data</button></section>}
  </div>;
}
