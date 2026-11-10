"use client";
import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { authErrorMessage, cooldownSeconds, EMAIL_LINK_COOLDOWN_SECONDS } from "@/lib/auth-feedback";
import styles from "./account.module.css";

export default function EmailLinkNotice({ email, kind, onDifferentEmail }: { email: string; kind: "signup" | "magic"; onDifferentEmail: () => void }) {
  const notice = useRef<HTMLElement>(null);
  const sending = useRef(false);
  const [until, setUntil] = useState(() => Date.now() + EMAIL_LINK_COOLDOWN_SECONDS * 1000);
  const [remaining, setRemaining] = useState(EMAIL_LINK_COOLDOWN_SECONDS);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => { notice.current?.focus(); }, []);
  useEffect(() => {
    const tick = () => setRemaining(cooldownSeconds(until, Date.now()));
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  async function resend() {
    const client = getSupabase();
    if (!client || sending.current || cooldownSeconds(until, Date.now()) > 0) return;
    sending.current = true; setBusy(true); setFeedback("");
    // Cool down failed attempts too: do not hammer a slow SMTP server.
    setUntil(Date.now() + EMAIL_LINK_COOLDOWN_SECONDS * 1000); setRemaining(EMAIL_LINK_COOLDOWN_SECONDS);
    try {
      const options = { emailRedirectTo: `${window.location.origin}/account` };
      const { error } = kind === "signup"
        ? await client.auth.resend({ type: "signup", email, options })
        : await client.auth.signInWithOtp({ email, options });
      if (error) throw error;
      setFeedback("A new link has been sent. Please use the newest email.");
    } catch (error) { setFeedback(authErrorMessage(error, "send")); }
    finally { setUntil(Date.now() + EMAIL_LINK_COOLDOWN_SECONDS * 1000); setRemaining(EMAIL_LINK_COOLDOWN_SECONDS); sending.current = false; setBusy(false); }
  }
  return <section ref={notice} className={`${styles.notice} ${styles.emailNotice}`} role="status" aria-live="polite" aria-atomic="false" aria-labelledby="email-link-heading" tabIndex={-1}>
    <p className="control">ACCOUNT FILE · EMAIL CHECK</p>
    <h2 id="email-link-heading">{kind === "signup" ? "Check your email to confirm your account" : "Your sign-in link is on its way"}</h2>
    <p>We sent {kind === "signup" ? "a confirmation link" : "a sign-in link"} to <strong className={styles.recipient}>{email}</strong>.</p>
    <ol className={styles.emailSteps}>
      <li>Open your inbox and look for our email.</li>
      <li>If it is not there, check your spam or junk folder. In Gmail, check the Promotions tab too.</li>
      <li>Open the link in the email to {kind === "signup" ? "confirm your account and sign in" : "sign in"}.</li>
    </ol>
    <p className={styles.encouragement}>Kaya mo ’to! Your study desk will be here.</p>
    <div className={styles.actions}>
      <button className="btn btn--primary" type="button" disabled={busy || remaining > 0} aria-describedby="resend-cooldown" onClick={() => void resend()}>{busy ? "Sending…" : "Resend link"}</button>
      <button className="btn btn--quiet" type="button" disabled={busy} onClick={onDifferentEmail}>Use a different email</button>
    </div>
    <p id="resend-cooldown" className="control" aria-live="off">{remaining > 0 ? `Resend available in ${remaining} seconds.` : "Still no email? You can request another link now."}</p>
    {feedback && <p>{feedback}</p>}
  </section>;
}
