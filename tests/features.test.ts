import {describe,it,expect} from "vitest";
import {manilaDay,dailyQuestion,dailyStreak,weakTopics,weakQuestionIds,validUsername,cleanDisplayName,normalizeOrg} from "@/lib/features";
import {needsAuth,safeNext,signInPath} from "@/lib/auth-paths";
import {createSession} from "@/lib/quiz";
import {questionBank,resolveQuestion} from "@/lib/bank";
import {emptyState,parseState,prune} from "@/lib/storage";
import {mergeProgress,reconcileProgress} from "@/lib/sync";
import {readFileSync} from "node:fs";
describe("account-required boundaries",()=>{
 it.each(["/practice","/session/abc","/mock","/drill","/history","/review"])('requires verified auth at %s',p=>expect(needsAuth(p)).toBe(true));
 it.each(["/","/tracks/dict","/learn/numerical","/bank","/sources","/news","/about","/exam-day","/leaderboard","/daily"])('keeps public reading at %s',p=>expect(needsAuth(p)).toBe(false));
 it.each(["https://evil.test","//evil.test","/\\evil.test","/\nmalicious","/account?next=/mock"])("rejects unsafe return %s",p=>expect(safeNext(p)).toBe("/"));
 it("preserves original query",()=>expect(signInPath('/mock?track=cse-pro')).toBe('/account?next=%2Fmock%3Ftrack%3Dcse-pro'));
 it("has independent server validation and a proxy",()=>{expect(readFileSync('src/proxy.ts','utf8')).toContain('auth.getUser()');expect(readFileSync('src/components/account/ProtectedShell.tsx','utf8')).toContain('serverAccount()');expect(readFileSync('src/lib/server-auth.ts','utf8')).toContain('auth.getUser()');});
});
describe("daily review",()=>{
 it("changes date at Manila midnight, not UTC midnight",()=>{expect(manilaDay(new Date('2026-11-09T15:59:59Z'))).toBe('2026-11-09');expect(manilaDay(new Date('2026-11-09T16:00:00Z'))).toBe('2026-11-10');});
 it("same deterministic question independent of order/user",()=>{expect(dailyQuestion('2026-11-10').id).toBe(dailyQuestion('2026-11-10').id);expect(questionBank).toContain(dailyQuestion('2026-11-10'));});
 it("counts unique completed days and allows yesterday until today is done",()=>{expect(dailyStreak([],"2026-11-10",["2026-11-08","2026-11-09","2026-11-09"])).toBe(2);expect(dailyStreak([],"2026-11-10",["2026-11-07"])).toBe(0);expect(dailyStreak([],"2026-11-10",["2026-11-08","2026-11-09","2026-11-10"])).toBe(3);});
 it("keeps streak dates through pruning and cross-device sync",()=>{const a=emptyState(),b=emptyState();a.dailyDays=['2026-11-09'];b.dailyDays=['2026-11-10'];expect(prune(a).dailyDays).toEqual(a.dailyDays);expect(mergeProgress(a,b).dailyDays).toHaveLength(2);expect(reconcileProgress(a,b,emptyState()).dailyDays).toHaveLength(2);expect(parseState(JSON.stringify(a)).dailyDays).toEqual(a.dailyDays);});
});
describe("weak-topic drill",()=>{
 const q=questionBank[0],other=questionBank.find(x=>x.skill!==q.skill)!;
 const session=createSession({id:'test',label:'test',track:'mixed',subjects:[q.subject,other.subject],questionIds:[q.id,other.id],seed:1,now:1,timeLimitSec:null});session.answers=[null,other.answer];session.submittedAt=2;
 it("ranks missed/unanswered topics below correctly answered topics",()=>{expect(weakTopics([session])[0].skill).toBe(q.skill);expect(weakTopics([session])[0].correct).toBe(0);});
 it("builds real unique question sets and ignores unfinished history",()=>{const ids=weakQuestionIds([session]);expect(ids.length).toBeGreaterThan(0);expect(new Set(ids).size).toBe(ids.length);expect(ids.every(id=>!!resolveQuestion(id))).toBe(true);expect(weakTopics([{...session,submittedAt:null}])).toEqual([]);});
});
describe("public identity and offline safety",()=>{
 it.each(['juan_dc','Ana.123','abc'])('accepts username %s',v=>expect(validUsername(v)).toBe(true));
 it.each(['ab','a'.repeat(21),'bad name','user@example.com','sh1t','putangina'])('rejects username %s',v=>expect(validUsername(v)).toBe(false));
 it("normalizes orgs and basic profanity",()=>{expect(normalizeOrg('  Sample   UNIVERSITY ')).toBe('sample university');expect(cleanDisplayName('G4go')).toBe(false);});
 it("does not cache private pages/API and contains real lesson precache",()=>{const sw=readFileSync('public/sw.js','utf8');for(const p of ['/account','/practice','/session','/mock','/api'])expect(sw).toContain(`"${p}"`);expect(sw).toContain('/learn/numerical');expect(sw).toContain('credentials:"omit"');expect(sw).not.toContain('cache.put(request,await');});
 it("keeps original headlines and explicitly labels untranslated explanations",()=>{expect(readFileSync('src/components/news/NewsItem.tsx','utf8')).toContain('{item.title}');expect(readFileSync('src/components/features/LocalizedExplanation.tsx','utf8')).toContain('wala pang maingat na nasuring salin');});
});
