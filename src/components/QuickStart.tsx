"use client";



import { useAccount } from "@/components/account/AccountProvider";
import { useRouter } from "next/navigation";
import { getTrack } from "@/content/taxonomy";
import type { SubjectId, TrackId } from "@/content/types";
import { selectQuestions } from "@/lib/quiz";
import { newSeed } from "@/lib/rng";
import { startSession } from "@/lib/session-actions";
import { useStoredState } from "@/lib/store";

interface Props {
  track: TrackId;
  subjects?: SubjectId[];
  count: number;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}

/** One-click short practice set: balanced across subjects, untimed. */
export default function QuickStart({ track, subjects, count, label, className, children }: Props) {
  const router = useRouter();
  const {user}=useAccount();
  const { settings } = useStoredState();
  const onClick = () => {
    if(!navigator.onLine){router.push("/offline");return;}
    if(!user){router.push(`/account?next=${encodeURIComponent(`/practice?track=${track}`)}`);return;}
    const seed = newSeed();
    const subs = subjects ?? getTrack(track).subjects;
    const ids = selectQuestions({ track, subjects: subs, count, seed });
    const id = startSession({
      label: label ?? `${getTrack(track).name} · ${ids.length}-item mixed set`,
      track,
      subjects: subs,
      questionIds: ids,
      timeLimitSec: null,
      seed,
      study: settings.studyMode,
    });
    router.push(`/session/${id}`);
  };
  return (
    <button type="button" className={className ?? "btn btn--quiet btn--small"} onClick={onClick}>
      {children ?? `Quick ${count}`}
    </button>
  );
}
