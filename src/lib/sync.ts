import { emptyState, parseState, prune, type StoredState } from "./storage";
import type { Session } from "./quiz";

function rank(s: Session): number { return (s.submittedAt !== null ? 1000000 : 0) + s.answers.filter(a => a !== null).length; }
/** Loss-averse merge: immutable attempt IDs deduplicate, submitted attempts beat open ones,
 * checklist/bookmark unions preserve discoveries, newest code wins. Never mix account IDs. */
export function mergeProgress(local: StoredState, remote: StoredState): StoredState {
  const sessions = new Map(remote.sessions.map(s => [s.id, s]));
  for (const s of local.sessions) {
    const old = sessions.get(s.id);
    if (!old || rank(s) > rank(old) || (rank(s) === rank(old) && (s.submittedAt ?? 0) >= (old.submittedAt ?? 0))) sessions.set(s.id, s);
  }
  const handsOn = { ...remote.handsOn };
  for (const [id, checks] of Object.entries(local.handsOn)) handsOn[id] = [...new Set([...(handsOn[id] ?? []), ...checks])].sort((a,b) => a-b);
  const codeDrafts = { ...remote.codeDrafts };
  for (const [key, draft] of Object.entries(local.codeDrafts)) {
    const previous = codeDrafts[key];
    if (!previous || draft.updatedAt > previous.updatedAt || (draft.updatedAt === previous.updatedAt && draft.code > previous.code)) codeDrafts[key] = draft;
  }
  const notes = { ...remote.notes };
  for (const [key, note] of Object.entries(local.notes)) if (!notes[key] || note.updatedAt >= notes[key].updatedAt) notes[key] = note;
  return prune({ ...local, dailyDays:[...new Set([...local.dailyDays,...remote.dailyDays])].sort(), sessions: [...sessions.values()].sort((a,b) => b.startedAt-a.startedAt || a.id.localeCompare(b.id)), bookmarks: [...new Set([...local.bookmarks,...remote.bookmarks])].sort(), handsOn, codeDrafts, notes });
}
export function decodeCloudState(data: unknown): StoredState { return parseState(JSON.stringify(data ?? emptyState())); }
export function hasProgress(state: StoredState): boolean { return !!(state.sessions.length || state.bookmarks.length || Object.keys(state.handsOn).length || Object.keys(state.codeDrafts).length || Object.keys(state.notes).length); }
export function scopeKey(userId: string | null): string { return userId ? `civil-and-code:v1:account:${userId}` : "civil-and-code:v1"; }

/** Three-way sync preserves intentional removals (unbookmarks/unticked checks) while
 * retaining independent changes from a second device. Only first-login import uses union. */
export function reconcileProgress(local: StoredState, remote: StoredState, base: StoredState): StoredState {
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const select = <T,>(ours: T, theirs: T, before: T): T => equal(ours, before) ? theirs : ours;
  const sessions = new Map<string, Session>();
  for (const id of new Set([...local.sessions,...remote.sessions,...base.sessions].map(s => s.id))) {
    const ours = local.sessions.find(s => s.id === id), theirs = remote.sessions.find(s => s.id === id), before = base.sessions.find(s => s.id === id);
    const next = select(ours, theirs, before);
    if (next) sessions.set(id, next);
  }
  const bookmarks = [...new Set([...local.bookmarks,...remote.bookmarks,...base.bookmarks])].filter(id => select(local.bookmarks.includes(id), remote.bookmarks.includes(id), base.bookmarks.includes(id))).sort();
  const handsOn: StoredState["handsOn"] = {};
  for (const id of new Set([...Object.keys(local.handsOn),...Object.keys(remote.handsOn),...Object.keys(base.handsOn)])) {
    const a=local.handsOn[id] ?? [], b=remote.handsOn[id] ?? [], c=base.handsOn[id] ?? [];
    handsOn[id]=[...new Set([...a,...b,...c])].filter(i => select(a.includes(i),b.includes(i),c.includes(i))).sort((x,y)=>x-y);
  }
  const codeDrafts: StoredState["codeDrafts"] = {};
  for (const key of new Set([...Object.keys(local.codeDrafts),...Object.keys(remote.codeDrafts),...Object.keys(base.codeDrafts)])) {
    const a=local.codeDrafts[key],b=remote.codeDrafts[key],c=base.codeDrafts[key];
    const chosen=select(a,b,c);
    const next = a && b && !equal(a,c) && !equal(b,c) ? (a.updatedAt >= b.updatedAt ? a : b) : chosen;
    if(next) codeDrafts[key]=next;
  }
  const dailyDays=[...new Set([...local.dailyDays,...remote.dailyDays,...base.dailyDays])].filter(day=>select(local.dailyDays.includes(day),remote.dailyDays.includes(day),base.dailyDays.includes(day))).sort();
  const notes: StoredState["notes"] = {};
  for (const key of new Set([...Object.keys(local.notes),...Object.keys(remote.notes),...Object.keys(base.notes)])) {
    const a=local.notes[key],b=remote.notes[key],c=base.notes[key];
    const next = a && b && !equal(a,c) && !equal(b,c) ? (a.updatedAt >= b.updatedAt ? a : b) : select(a,b,c);
    if(next) notes[key]=next;
  }
  return prune({ version:1, notes, dailyDays, sessions:[...sessions.values()], bookmarks,handsOn,codeDrafts,settings:select(local.settings,remote.settings,base.settings) });
}
