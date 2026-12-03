"use client";
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { findSubject } from "@/content/taxonomy";
import { formatDateTime } from "@/lib/format";
import { useHydrated, useStoredState } from "@/lib/store";

export default function NotesIndex() {
  const state = useStoredState(); const hydrated = useHydrated();
  const entries = Object.entries(state.notes).filter(([k]) => findSubject(k)).sort((a, b) => b[1].updatedAt - a[1].updatedAt);
  if (!hydrated) return <p className="muted"><T text="Loading your notes…"/></p>;
  if (!entries.length) return <section className="feature-card"><h2><T text="No notes yet"/></h2><p><T text="Open any subject's study notes, write in the My notes box or highlight a passage, and it will appear here."/></p><Link className="btn" href="/tracks/cse-professional"><T text="Browse subjects"/></Link></section>;
  return <div className="stack">{entries.map(([subject, n]) => <section key={subject} className="feature-card">
    <p className="control"><T text="Updated "/>{formatDateTime(n.updatedAt)}</p>
    <h2>{findSubject(subject)!.title}</h2>
    {n.text ? <p className="notes-preview">{n.text.length > 600 ? n.text.slice(0, 600) + "…" : n.text}</p> : null}
    {n.highlights.length ? <ul className="notes-highlights">{n.highlights.slice(0, 5).map((h) => <li key={h}><mark>{h}</mark></li>)}{n.highlights.length > 5 ? <li className="small muted">+{n.highlights.length - 5}</li> : null}</ul> : null}
    <Link className="btn btn--small" href={`/learn/${subject}`}><T text="Open lesson and notes"/></Link>
  </section>)}</div>;
}
