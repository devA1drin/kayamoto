"use client";
import { T, translate, useLanguage } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getTrack } from "@/content/taxonomy";
import type { TrackId } from "@/content/types";
import { selectQuestions } from "@/lib/quiz";
import { newSeed } from "@/lib/rng";
import { createRoom, joinRoom, myRooms, normalizeCode, ROOM_CODE } from "@/lib/rooms";

const TRACKS: TrackId[] = ["cse-pro", "cse-sub", "dict"];
const STATUS: Record<string, string> = { open: "Waiting to start", running: "In progress", closed: "Closed" };

export default function RoomsHome() {
  const router = useRouter(); const { lang } = useLanguage();
  const [title, setTitle] = useState(""); const [track, setTrack] = useState<TrackId>("cse-pro");
  const [count, setCount] = useState(20); const [minutes, setMinutes] = useState(20);
  const [code, setCode] = useState(""); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const [rooms, setRooms] = useState<Awaited<ReturnType<typeof myRooms>>>([]);
  useEffect(() => { let on = true; myRooms().then((r) => { if (on) setRooms(r); }).catch(() => {}); return () => { on = false; }; }, []);
  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const seed = newSeed();
      const ids = selectQuestions({ track, subjects: getTrack(track).subjects, count, seed });
      if (ids.length < 5) throw new Error("Invalid question list");
      const room = await createRoom(title.trim(), track, ids, seed, minutes * 60);
      router.push(`/rooms/${room.code}`);
    } catch (err) { setMessage(err instanceof Error ? err.message : "The study-room service is not reachable right now. Please try again."); setBusy(false); }
  }
  async function join(e: React.FormEvent) {
    e.preventDefault(); const c = normalizeCode(code);
    if (!ROOM_CODE.test(c)) { setMessage("Enter the 6-character room code."); return; }
    setBusy(true); setMessage("");
    try { await joinRoom(c); router.push(`/rooms/${c}`); } catch (err) { setMessage(err instanceof Error ? err.message : ""); setBusy(false); }
  }
  return <div className="stack">
    <div className="feature-grid">
      <form className="feature-card room-form" onSubmit={join}>
        <h2><T text="Join a room"/></h2>
        <label><T text="Room code"/><input value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} inputMode="text" autoCapitalize="characters" autoComplete="off" maxLength={6} placeholder="ABC234" className="room-code-input" required/></label>
        <button className="btn btn--primary" disabled={busy}><T text="Join room"/></button>
      </form>
      <form className="feature-card room-form" onSubmit={create}>
        <h2><T text="Open a room"/></h2>
        <label><T text="Room title"/><input value={title} onChange={(e) => setTitle(e.target.value)} minLength={3} maxLength={40} required placeholder={translate("e.g. Saturday review group", lang)}/></label>
        <label><T text="Exam"/><select value={track} onChange={(e) => setTrack(e.target.value as TrackId)}>{TRACKS.map((t) => <option key={t} value={t}>{getTrack(t).name}</option>)}</select></label>
        <div className="row">
          <label><T text="Items"/><select value={count} onChange={(e) => setCount(Number(e.target.value))}>{[10, 20, 30, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label><T text="Minutes"/><select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[5, 10, 15, 20, 30, 45, 60].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        <p className="small muted"><T text="Items are drawn from this site's original practice bank across the exam's subjects. Scores are self-reported practice results, never exam grades."/></p>
        <button className="btn btn--primary" disabled={busy}><T text="Open room"/></button>
      </form>
    </div>
    <p role="status"><T text={message}/></p>
    <section className="feature-card">
      <h2><T text="My rooms"/></h2>
      {rooms.length ? <ul className="room-list">{rooms.map((r) => <li key={r.code}><Link href={`/rooms/${r.code}`}><strong className="room-code">{r.code}</strong> {r.title}</Link> <span className="tag"><T text={STATUS[r.status] ?? r.status}/></span></li>)}</ul> : <p className="muted"><T text="You have not joined any rooms yet."/></p>}
    </section>
  </div>;
}
