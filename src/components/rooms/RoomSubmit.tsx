"use client";
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { scoreSession, type Session } from "@/lib/quiz";
import { getRoom, submitRoom } from "@/lib/rooms";

/** After a room attempt is submitted locally, report the self-scored total to the room once. */
export default function RoomSubmit({ session }: { session: Session }) {
  const [status, setStatus] = useState("Sending your result to the room…"); const sent = useRef(false);
  useEffect(() => {
    if (!session.room || sent.current) return; sent.current = true;
    (async () => {
      try {
        const room = await getRoom(session.room!);
        if (room.mine?.submitted) { setStatus("Your result is already in the room."); return; }
        const sc = scoreSession(session);
        await submitRoom(session.room!, session.id, sc.correct, sc.total);
        setStatus("Your result was sent to the room.");
      } catch (e) { setStatus(e instanceof Error ? e.message : "The study-room service is not reachable right now. Please try again."); sent.current = false; }
    })();
  }, [session]);
  return <section className="feature-card no-print" aria-live="polite"><p className="control"><T text="Study room"/> {session.room}</p><p><T text={status}/></p><Link className="btn btn--small" href={`/rooms/${session.room}`}><T text="Open the room result"/></Link></section>;
}
