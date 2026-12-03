import { scoreSession } from "./quiz";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { StoredState } from "./storage";
import { decodeCloudState, reconcileProgress } from "./sync";

/** Optimistic revision check prevents silent snapshot overwrites by another device. */
export async function pullProgress(client: SupabaseClient, userId: string): Promise<StoredState> {
  const { data, error } = await client.from("account_progress").select("state").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return decodeCloudState(data?.state);
}
export async function pushProgress(client: SupabaseClient, userId: string, local: StoredState, base: StoredState): Promise<StoredState> {
  let merged = local;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await client.from("account_progress").select("state,revision").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    merged = reconcileProgress(local, decodeCloudState(data?.state), base);
    if (!data) {
      const inserted = await client.from("account_progress").insert({ user_id: userId, state: merged, revision: 1 });
      if (inserted.error?.code === "23505") continue;
      if (inserted.error) throw inserted.error;
    } else {
      const updated = await client.from("account_progress").update({ state: merged, revision: data.revision + 1 }).eq("user_id", userId).eq("revision", data.revision).select("revision");
      if (updated.error) throw updated.error;
      if (!updated.data?.length) continue;
    }
    await writeLedgers(client, userId, merged);
    return merged;
  }
  throw new Error("Another device is saving. Retry sync in a moment; local work is safe.");
}

export async function writeLedgers(client: SupabaseClient, userId: string, state: StoredState): Promise<void> {
  const results = state.sessions.filter(s => s.submittedAt !== null && s.kind !== "mock").map(s => ({ user_id: userId, attempt_id: s.id, track: s.track, payload: s, completed_at: new Date(s.submittedAt!).toISOString() }));
  const mocks = state.sessions.filter(s => s.submittedAt !== null && s.kind === "mock").map(s => ({ user_id: userId, attempt_id: s.id, track: s.track, payload: s, completed_at: new Date(s.submittedAt!).toISOString() }));
  const progress = new Map<string, { user_id: string; question_id: string; attempts: number; last_answer: number; last_seen: number }>();
  for (const s of [...state.sessions].sort((a,b) => a.startedAt-b.startedAt)) s.questionIds.forEach((id, i) => {
    if (s.answers[i] === null) return;
    const old = progress.get(id);
    progress.set(id, { user_id: userId, question_id: id, attempts: (old?.attempts ?? 0)+1, last_answer: s.answers[i]!, last_seen: s.submittedAt ?? s.startedAt });
  });
  const code = Object.entries(state.codeDrafts).map(([key, draft]) => ({ user_id: userId, exercise_id: key.split(":")[0], language: key.split(":")[1], source: draft.code, passed: draft.passed, updated_at: new Date(draft.updatedAt).toISOString() }));
  const jobs = [
    results.length ? client.from("cse_results").upsert(results, { onConflict: "user_id,attempt_id" }) : null,
    mocks.length ? client.from("mock_attempts").upsert(mocks, { onConflict: "user_id,attempt_id" }) : null,
    progress.size ? client.from("question_progress").upsert([...progress.values()], { onConflict: "user_id,question_id" }) : null,
    code.length ? client.from("hands_on_code").upsert(code, { onConflict: "user_id,exercise_id,language" }) : null,
  ].filter(Boolean);
  const notes = Object.entries(state.notes ?? {}).map(([subject, n]) => ({ user_id: userId, subject, note: n.text, highlights: n.highlights, updated_at: new Date(n.updatedAt).toISOString() }));
  const keep = notes.map(n => n.subject);
  const noteJobs: PromiseLike<{ error: unknown }>[] = [
    keep.length ? client.from("lesson_notes").delete().eq("user_id", userId).not("subject", "in", `(${keep.join(",")})`) : client.from("lesson_notes").delete().eq("user_id", userId),
  ];
  if (notes.length) noteJobs.push(client.from("lesson_notes").upsert(notes, { onConflict: "user_id,subject" }));
  const answers = [...await Promise.all(jobs), ...await Promise.all(noteJobs)];
  const {data:participation}=await client.from("leaderboard_profiles").select("user_id").eq("user_id",userId).maybeSingle();
  if(participation){const scores=state.sessions.filter(s=>s.submittedAt!==null).map(s=>{const score=scoreSession(s);return {user_id:userId,attempt_id:s.id,correct:score.correct,total:score.total,kind:s.kind==="mock"?"mock":"practice",completed_at:new Date(s.submittedAt!).toISOString()};});if(scores.length){const {error}=await client.from("practice_scores").upsert(scores,{onConflict:"user_id,attempt_id"});if(error)throw error;}}
  const failure = answers.find(r => r?.error)?.error;
  if (failure) throw failure;
}
