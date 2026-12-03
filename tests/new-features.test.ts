import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createSession, type Session } from "@/lib/quiz";
import { questionBank } from "@/lib/bank";
import { srsSchedule, dueItems, upcomingCounts, addDays, MASTERED_STAGE } from "@/lib/srs";
import { subjectTrends, paceHistory, cseReadiness } from "@/lib/analytics";
import { glossary, glossarySplit, glossaryAreasFor } from "@/content/glossary";
import { emptyState, parseState, saveNote } from "@/lib/storage";
import { mergeProgress, reconcileProgress } from "@/lib/sync";
import { parsePrefs, resolvedScheme, PREFS_BOOT_SCRIPT } from "@/lib/prefs";
import { needsAuth } from "@/lib/auth-paths";
import { normalizeCode, ROOM_CODE, roomError } from "@/lib/rooms";

const at = (day: string, hourManila = 10) => Date.parse(`${day}T${String(hourManila - 8).padStart(2, "0")}:00:00Z`);
const q = questionBank[0];
function attempt(id: string, day: string, correct: boolean, extra: Partial<Session> = {}): Session {
  const s = createSession({ id, label: id, track: "mixed", subjects: [q.subject], questionIds: [q.id], seed: 1, now: at(day) - 60000, timeLimitSec: null });
  s.answers = [correct ? q.answer : (q.answer + 1) % q.choices.length]; s.submittedAt = at(day);
  return { ...s, ...extra };
}

describe("spaced repetition ladder (1/3/7/21 days)", () => {
  it("schedules a miss for the next Manila day and climbs only on on-time correct reviews", () => {
    let s = srsSchedule([attempt("a", "2026-12-01", false)], []);
    expect(s[0]).toMatchObject({ stage: 0, dueDay: "2026-12-02", reason: "missed" });
    s = srsSchedule([attempt("a", "2026-12-01", false), attempt("b", "2026-12-01", true)], []);
    expect(s[0].stage).toBe(0); // early correct answer does not count
    s = srsSchedule([attempt("a", "2026-12-01", false), attempt("b", "2026-12-02", true)], []);
    expect(s[0]).toMatchObject({ stage: 1, dueDay: "2026-12-05" });
    s = srsSchedule([attempt("a", "2026-12-01", false), attempt("b", "2026-12-02", true), attempt("c", "2026-12-05", true), attempt("d", "2026-12-12", true), attempt("e", "2027-01-02", true)], []);
    expect(s[0]).toMatchObject({ stage: MASTERED_STAGE, dueDay: null });
  });
  it("resets after a later miss and treats bookmarks as due now", () => {
    const s = srsSchedule([attempt("a", "2026-12-01", false), attempt("b", "2026-12-02", true), attempt("c", "2026-12-06", false)], []);
    expect(s[0]).toMatchObject({ stage: 0, dueDay: "2026-12-07" });
    const b = srsSchedule([], [q.id]);
    expect(b[0].reason).toBe("bookmarked");
    expect(dueItems(b, "2026-12-03")).toHaveLength(1);
  });
  it("counts due today (including overdue) and the coming week", () => {
    const items = srsSchedule([attempt("a", "2026-12-01", false)], []);
    expect(upcomingCounts(items, "2026-12-01", 7)).toEqual([0, 1, 0, 0, 0, 0, 0]);
    expect(upcomingCounts(items, "2026-12-09", 7)[0]).toBe(1);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("ignores unsubmitted sets", () => {
    expect(srsSchedule([{ ...attempt("a", "2026-12-01", false), submittedAt: null }], [])).toEqual([]);
  });
});

describe("practice analytics", () => {
  it("builds per-subject trends and pace from submitted sets only", () => {
    const sessions = [attempt("a", "2026-12-01", false), attempt("b", "2026-12-02", true)];
    const t = subjectTrends(sessions);
    expect(t[0].points.map((p) => p.pct)).toEqual([0, 100]);
    expect(t[0].overallPct).toBe(50);
    const p = paceHistory(sessions);
    expect(p[0].secPerItem).toBe(60);
  });
  it("never claims readiness without enough practice and labels the 80% yardstick honestly", () => {
    expect(cseReadiness([attempt("a", "2026-12-01", true, { track: "cse-pro" })], "cse-pro").band).toBe("not-enough");
    const view = readFileSync("src/components/analytics/AnalyticsView.tsx", "utf8");
    expect(view).toContain("80% of items correct is not the same as passing");
    expect(view).toContain("no verified passing rule");
  });
});

describe("glossary tooltips", () => {
  it("links only the first occurrence and respects subject areas", () => {
    const used = new Set<string>();
    const parts = glossarySplit("A ratio compares; another ratio follows. Binary stays plain.", used, glossaryAreasFor("numerical"));
    expect(parts.filter((p) => typeof p !== "string")).toEqual([{ text: "ratio", id: "ratio" }]);
    expect(glossarySplit("ratio again", used, ["numerical"])).toEqual(["ratio again"]);
  });
  it("has unique ids and both English and Filipino text for every term", () => {
    expect(new Set(glossary.map((g) => g.id)).size).toBe(glossary.length);
    for (const g of glossary) { expect(g.en.length).toBeGreaterThan(10); expect(g.fil.length).toBeGreaterThan(5); }
  });
  it("does not match inside other words", () => {
    expect(glossarySplit("rational arrays", new Set(), ["numerical"]).filter((p) => typeof p !== "string")).toEqual([]);
  });
});

describe("private notes in the synced snapshot", () => {
  it("sanitizes notes and drops unknown subjects", () => {
    const s = saveNote(emptyState(), "numerical", { text: "remember ratios", highlights: ["a ratio", "a ratio", ""] }, 5);
    const raw = JSON.stringify({ ...s, notes: { ...s.notes, "not-a-subject": { text: "x", highlights: [], updatedAt: 1 } } });
    const parsed = parseState(raw);
    expect(parsed.notes).toEqual({ numerical: { text: "remember ratios", highlights: ["a ratio"], updatedAt: 5 } });
    expect(saveNote(parsed, "numerical", { text: "", highlights: [] }).notes).toEqual({});
  });
  it("merges and reconciles notes without losing the newest edit", () => {
    const base = saveNote(emptyState(), "numerical", { text: "v1" }, 1);
    const local = saveNote(base, "numerical", { text: "local" }, 3);
    const remote = saveNote(base, "numerical", { text: "remote" }, 2);
    expect(reconcileProgress(local, remote, base).notes.numerical.text).toBe("local");
    expect(mergeProgress(emptyState(), remote).notes.numerical.text).toBe("remote");
  });
});

describe("display preferences, rooms and auth boundaries", () => {
  it("parses display prefs defensively", () => {
    expect(parsePrefs('{"theme":"dark","size":"xlarge","spacing":"relaxed","font":"readable"}')).toEqual({ theme: "dark", size: "xlarge", spacing: "relaxed", font: "readable" });
    expect(parsePrefs("not json").theme).toBe("light");
    expect(parsePrefs('{"theme":"neon"}').theme).toBe("light");
    expect(resolvedScheme("auto", true)).toBe("dark");
    expect(resolvedScheme("auto", false)).toBe("light");
    expect(resolvedScheme("light", true)).toBe("light");
    expect(resolvedScheme("dark", false)).toBe("dark");
    expect(PREFS_BOOT_SCRIPT).toContain("dataset.scheme");
  });
  it("requires sign-in for analytics and rooms but keeps notes, glossary and print packs public", () => {
    for (const p of ["/analytics", "/rooms", "/rooms/ABC234", "/review/print"]) expect(needsAuth(p)).toBe(true);
    for (const p of ["/notes", "/glossary", "/print", "/print/numerical"]) expect(needsAuth(p)).toBe(false);
    expect(readFileSync("src/proxy.ts", "utf8")).toContain('"/rooms/:path*"');
  });
  it("normalizes room codes and never echoes raw database errors", () => {
    expect(normalizeCode(" abc-234 ")).toBe("ABC234");
    expect(ROOM_CODE.test("ABC234")).toBe(true);
    expect(ROOM_CODE.test("ABCI01")).toBe(false);
    expect(roomError({ message: "duplicate key value violates unique constraint secret_index" })).toBe("The study-room service is not reachable right now. Please try again.");
    expect(roomError({ message: "P0001: This room has already started" })).toBe("This room has already started");
  });
  it("study-room SQL keeps scores private until everyone submits", () => {
    const sql = readFileSync("supabase/migrations/20261203060000_notes_and_study_rooms.sql", "utf8");
    expect(sql).toContain("agg.submitted = agg.members");
    expect(sql).toMatch(/revoke all on public\.study_rooms from anon, authenticated/);
    expect(sql).not.toMatch(/'correct', correct[^)]*\) order by joined_at/);
  });
});
