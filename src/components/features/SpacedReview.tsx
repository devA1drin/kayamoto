"use client";
import { T, translate, useLanguage } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAccount } from "@/components/account/AccountProvider";
import { resolveQuestion } from "@/lib/bank";
import { manilaDay } from "@/lib/features";
import { startSession } from "@/lib/session-actions";
import { dueItems, MASTERED_STAGE, srsSchedule, upcomingCounts } from "@/lib/srs";
import { useHydrated, useStoredState } from "@/lib/store";

const MAX_REVIEW = 30;

export default function SpacedReview({ compact = false }: { compact?: boolean }) {
  const state = useStoredState(); const hydrated = useHydrated(); const { user } = useAccount(); const router = useRouter(); const { lang } = useLanguage();
  const [message, setMessage] = useState("");
  const today = hydrated ? manilaDay() : "";
  const items = hydrated ? srsSchedule(state.sessions, state.bookmarks) : [];
  const due = hydrated ? dueItems(items, today) : [];
  const upcoming = hydrated ? upcomingCounts(items, today, 7) : [];
  const mastered = items.filter((i) => i.stage >= MASTERED_STAGE).length;
  async function start() {
    if (!user) { router.push("/account?next=%2Freview"); return; }
    try { const r = await fetch("/api/auth/check", { cache: "no-store" }); if (!r.ok) { router.push("/account?next=%2Freview"); return; } }
    catch { setMessage("Reconnect to start a new drill. Saved lessons remain available offline."); return; }
    const ids = due.slice(0, MAX_REVIEW).map((i) => i.id);
    if (!ids.length) return;
    const subjects = [...new Set(ids.map((id) => resolveQuestion(id)!.subject))];
    const id = startSession({ label: "Spaced review", track: "mixed", subjects, questionIds: ids, timeLimitSec: null, study: true });
    router.push(`/session/${id}`);
  }
  const max = Math.max(1, ...upcoming);
  return <section className="feature-card srs-card" aria-labelledby="srs-h">
    <p className="control"><T text="SPACED REPETITION"/></p>
    <h2 id="srs-h"><T text="Due for review today"/></h2>
    <p className="srs-count" aria-live="polite"><span className="srs-num">{hydrated ? due.length : "–"}</span> <T text={due.length === 1 ? "item due" : "items due"}/></p>
    {!compact && hydrated && <>
      <div className="srs-bars" role="img" aria-label={translate("Items due over the next 7 days", lang) + ": " + upcoming.join(", ")}>
        {upcoming.map((n, i) => <div key={i} className="srs-bar"><span style={{ height: `${Math.round((n / max) * 100)}%` }} /><small>{i === 0 ? translate("Today", lang) : `+${i}`}</small><b>{n}</b></div>)}
      </div>
      <p className="small muted">{items.length} <T text="items scheduled"/> · {mastered} <T text="mastered"/></p>
    </>}
    {user ? <button type="button" className="btn btn--primary" disabled={!due.length} onClick={start}><T text={due.length ? "Start spaced review" : "Nothing due today"}/></button>
      : <Link className="btn" href="/account?next=%2Freview"><T text="Sign up to start your review"/></Link>}
    {!compact && <p className="muted small"><T text="Missed and bookmarked items return after 1, 3, 7 and 21 days. A miss restarts the ladder; answering correctly before the due day does not move it forward. Up to 30 due items per review."/></p>}
    <p role="status" className="small"><T text={message}/></p>
  </section>;
}
