"use client";
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getTrack } from "@/content/taxonomy";
import { resolveQuestion } from "@/lib/bank";
import { formatMinutes } from "@/lib/format";
import { closeRoom, getRoom, leaveRoom, normalizeCode, ROOM_CODE, startRoom, type RoomView as Room } from "@/lib/rooms";
import { startSession } from "@/lib/session-actions";
import { useHydrated, useStoredState } from "@/lib/store";

export default function RoomView({ code: raw }: { code: string }) {
  const code = normalizeCode(raw); const router = useRouter(); const state = useStoredState(); const hydrated = useHydrated();
  const [room, setRoom] = useState<Room | null>(null); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const refresh = useCallback(() => getRoom(code).then((r) => setRoom(r), (e) => setMessage(e instanceof Error ? e.message : "")), [code]);
  useEffect(() => {
    if (!ROOM_CODE.test(code)) return;
    const first = setTimeout(refresh, 0);
    const t = setInterval(refresh, 8000); const c = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearTimeout(first); clearInterval(t); clearInterval(c); };
  }, [code, refresh]);
  if (!ROOM_CODE.test(code)) return <div className="page"><h1><T text="Room not found"/></h1><Link className="btn" href="/rooms"><T text="Back to study rooms"/></Link></div>;
  const local = hydrated ? state.sessions.find((s) => s.room === code) : undefined;
  const endsAt = room?.ends_at ? Date.parse(room.ends_at) : null;
  const remaining = endsAt ? Math.max(0, Math.floor((endsAt - now) / 1000)) : null;
  async function act(fn: () => Promise<unknown>) { setBusy(true); setMessage(""); try { await fn(); await refresh(); } catch (e) { setMessage(e instanceof Error ? e.message : ""); } setBusy(false); }
  function take() {
    if (!room || remaining === null) return;
    if (local) { router.push(`/session/${local.id}`); return; }
    const ids = room.question_ids.filter((id) => resolveQuestion(id));
    if (ids.length !== room.question_ids.length) { setMessage("This room uses items that are not available in this version of the site. Refresh the page."); return; }
    const subjects = [...new Set(ids.map((id) => resolveQuestion(id)!.subject))];
    const id = startSession({ label: `Room ${room.code} · ${room.title}`, track: room.track, subjects, questionIds: ids, timeLimitSec: Math.max(30, remaining), seed: room.seed, room: room.code });
    router.push(`/session/${id}`);
  }
  return <div className="page">
    <div className="sheet-head room-head">
      <p className="control"><T text="Study room"/> · {room ? getTrack(room.track).name : ""}</p>
      <h1>{room?.title ?? code} <span className="room-code">{code}</span></h1>
      {room && <p className="small"><T text={room.status === "open" ? "Waiting for the host to start" : room.status === "running" ? "In progress" : "Closed"}/> · {room.question_ids.length} <T text="items"/> · {formatMinutes(room.duration_sec)}</p>}
    </div>
    {!room ? <p role="status"><T text={message || "Loading room…"}/></p> : <div className="stack">
      {room.status === "running" && remaining !== null && <section className="feature-card" aria-live="polite">
        <h2><T text="Time left"/>: <span className="num">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</span></h2>
        {room.mine?.submitted ? <p><T text={room.combined ? "Everyone has submitted. The group result is below." : "You have submitted. Waiting for the others."}/></p>
          : remaining > 0 ? <button className="btn btn--primary" onClick={take}><T text={local ? "Continue the room mock" : "Take the room mock"}/></button>
          : <p><T text="Time is up for this room."/></p>}
      </section>}
      {room.status === "open" && <section className="feature-card">
        <p><T text="Share this code with your group. Everyone must join before the host starts; late joiners cannot enter a started room."/></p>
        {room.is_host ? <button className="btn btn--primary" disabled={busy} onClick={() => act(() => startRoom(code))}><T text="Start the timer for everyone"/></button> : <p className="muted"><T text="Waiting for the host to start"/></p>}
        <button className="btn btn--quiet" disabled={busy} onClick={() => act(async () => { await leaveRoom(code); router.push("/rooms"); })}><T text={room.is_host ? "Cancel this room" : "Leave room"}/></button>
      </section>}
      <section className="feature-card">
        <h2><T text="Members"/> ({room.members.length})</h2>
        <ul className="room-list">{room.members.map((m, i) => <li key={i}>{m.name}{m.is_host ? " ★" : ""}{m.is_me ? <T text=" (you)"/> : null} {room.status !== "open" && <span className={`tag ${m.submitted ? "tag--good" : ""}`}><T text={m.submitted ? "Submitted" : "Not yet submitted"}/></span>}</li>)}</ul>
      </section>
      <section className="feature-card" aria-live="polite">
        <h2><T text="Group result"/></h2>
        {room.combined ? <>
          <p className="analytics-big">{room.combined.average_pct}%</p>
          <p>{room.combined.correct} / {room.combined.total} <T text="items correct across the group"/> · {room.combined.submitted} <T text="of"/> {room.combined.members} <T text="members submitted"/></p>
          {room.mine?.submitted && <p className="small"><T text="Your own result: "/>{room.mine.correct} / {room.mine.total}{local ? <> · <Link href={`/session/${local.id}`}><T text="review your answers"/></Link></> : null}</p>}
          <p className="small muted"><T text="Self-reported practice results. Individual scores are never shown to other members."/></p>
        </> : <p className="muted"><T text="The combined result appears only after every member submits."/></p>}
        {room.is_host && room.status === "running" && remaining === 0 && !room.combined && <button className="btn" disabled={busy} onClick={() => act(() => closeRoom(code))}><T text="Close the room and show results for those who submitted"/></button>}
      </section>
      <p role="status"><T text={message}/></p>
      <Link className="btn btn--quiet" href="/rooms"><T text="Back to study rooms"/></Link>
    </div>}
  </div>;
}
