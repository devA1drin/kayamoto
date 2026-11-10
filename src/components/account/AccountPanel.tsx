"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useAccount } from "./AccountProvider";
import { getSupabase } from "@/lib/supabase";
import { useStoredState } from "@/lib/store";
import { scopeKey } from "@/lib/sync";
import styles from "./account.module.css";

export default function AccountPanel() {
  const account=useAccount(); const state=useStoredState();
  const [mode,setMode]=useState<"login"|"signup"|"magic">("login");
  const [email,setEmail]=useState("");const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
  async function authenticate(event: FormEvent) {
    event.preventDefault(); const client=getSupabase(); if(!client) return;
    setBusy(true); setMessage("");
    try {
      const redirect=`${window.location.origin}/account`;
      const result=mode==="signup" ? await client.auth.signUp({email,password,options:{emailRedirectTo:redirect}}) : mode==="magic" ? await client.auth.signInWithOtp({email,options:{emailRedirectTo:redirect}}) : await client.auth.signInWithPassword({email,password});
      if(result.error) throw result.error;
      setPassword("");setMessage(mode==="magic" ? "Check your email for a one-time sign-in link." : mode==="signup" ? "Account request received. If confirmation is required, check your email before signing in." : "Signed in.");
    } catch(e) { setMessage(e instanceof Error ? e.message : "Unable to sign in."); } finally { setBusy(false); }
  }
  async function signOut() { setBusy(true); try { await account.syncNow(); const r=await getSupabase()?.auth.signOut(); if(r?.error) throw r.error; } catch(e) { setMessage(e instanceof Error ? e.message : "Sign out failed."); } finally { setBusy(false); } }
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
    } catch(e) {setMessage(e instanceof Error ? e.message : "Deletion failed; nothing was hidden. Retry later.");} finally {setBusy(false);}
  }
  return <div className={styles.panel}>
    <p className="control" role="status">{account.status}</p>
    {!account.configured && <div className={styles.notice}><h2>Account connection pending</h2><p>Guest review and the code workbench work now. Cloud sign-in will be enabled after the site owner chooses the Supabase organization and the free project is connected. No progress has been uploaded.</p></div>}
    {account.user ? <>
      <h2>Your account file</h2><p>Signed in as {account.user.email}. Your account cache is separate from guest mode and other accounts on this device.</p>
      {account.mergePending && <div className={styles.notice}><h3>Bring your guest work along?</h3><p>Merge this browser’s guest attempts, bookmarks, checklists and code into this account. Matching attempt IDs are deduplicated; the newest code draft wins.</p><div className={styles.actions}><button className="btn btn--primary" onClick={()=>account.chooseMerge(true)}>Merge guest progress</button><button className="btn" onClick={()=>account.chooseMerge(false)}>Keep guest work separate</button></div></div>}
      <div className={styles.actions}><button className="btn" disabled={busy} onClick={()=>void account.syncNow()}>Sync now</button><button className="btn" disabled={busy} onClick={signOut}>Sign out</button></div>
    </> : <form onSubmit={authenticate} className={styles.form}>
      <h2>{mode==="login" ? "Sign in" : mode==="signup" ? "Open a study account" : "Email me a magic link"}</h2>
      <fieldset disabled={!account.configured || busy}><legend>Email sign-in</legend>
        <label>Email<input type="email" autoComplete="email" value={email} required onChange={e=>setEmail(e.target.value)} /></label>
        {mode!=="magic" && <label>Password<input type="password" autoComplete={mode==="signup" ? "new-password" : "current-password"} minLength={8} value={password} required onChange={e=>setPassword(e.target.value)} /></label>}
        <button className="btn btn--primary" type="submit">{busy ? "Working…" : mode==="magic" ? "Send magic link" : mode==="signup" ? "Create account" : "Sign in"}</button>
      </fieldset>
      <div className={styles.actions}><button className="btn btn--quiet" type="button" onClick={()=>setMode("login")}>Sign in</button><button className="btn btn--quiet" type="button" onClick={()=>setMode("signup")}>Create account</button><button className="btn btn--quiet" type="button" onClick={()=>setMode("magic")}>Use magic link</button></div>
      <p className="muted">Guest mode needs no account. Google login is not enabled: it requires separately configured OAuth credentials. Account email delivery depends on Supabase confirmation and SMTP settings.</p>
    </form>}
    <dl className={styles.summary}><div><dt>Completed sets</dt><dd>{state.sessions.filter(s=>s.submittedAt!==null && s.kind!=="mock").length}</dd></div><div><dt>Full mock attempts</dt><dd>{state.sessions.filter(s=>s.submittedAt!==null && s.kind==="mock").length}</dd></div><div><dt>Questions answered</dt><dd>{new Set(state.sessions.flatMap(s=>s.questionIds.filter((_,i)=>s.answers[i]!==null))).size}</dd></div><div><dt>Code drafts / sample passes</dt><dd>{Object.keys(state.codeDrafts).length} / {Object.values(state.codeDrafts).filter(d=>d.passed).length}</dd></div></dl>
    <p>Sample passes are self-service practice results, not verified examination grades. <Link href="/history">View attempt history</Link> · <Link href="/hands-on">Open the DICT workbench</Link></p>
    {account.user && <section className={styles.danger}><h2>Delete account and data</h2><p>Permanently removes the account, cloud attempts, question progress, saved code, active sessions and this device’s account cache. Guest data stays separate.</p><button className="btn" disabled={busy} onClick={removeAccount}>Delete my account and cloud data</button></section>}
    <p role="status" aria-live="polite">{message}</p>
  </div>;
}
