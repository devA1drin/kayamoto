import { describe, it, expect } from "vitest";
import { emptyState, parseState } from "@/lib/storage";
import { mergeProgress, reconcileProgress, hasProgress, scopeKey, decodeCloudState } from "@/lib/sync";
import { createSession, selectAnswer, submitSession } from "@/lib/quiz";
const session = (id: string) => createSession({id,label:id,track:"dict",subjects:["networking"],questionIds:["net-001"],seed:1,now:1000,timeLimitSec:null});
describe("guest import and cloud reconciliation",()=>{
  it("does not mutate either side and deduplicates attempt IDs",()=>{
    const a={...emptyState(),sessions:[session("a")]},b={...emptyState(),sessions:[session("a"),session("b")]};
    const before=JSON.stringify([a,b]);expect(mergeProgress(a,b).sessions).toHaveLength(2);expect(JSON.stringify([a,b])).toBe(before);
  });
  it("never replaces a submitted mock with an open attempt",()=>{
    const s=session("x"),done=submitSession(selectAnswer(s,0,1),2000);
    expect(mergeProgress({...emptyState(),sessions:[s]},{...emptyState(),sessions:[done]}).sessions[0].submittedAt).toBe(2000);
  });
  it("unions bookmarks and checklist items only on an explicit import",()=>{
    const a={...emptyState(),bookmarks:["net-001"],handsOn:{task:[0]}},b={...emptyState(),bookmarks:["net-001","net-002"],handsOn:{task:[1]}};
    expect(mergeProgress(a,b)).toMatchObject({bookmarks:["net-001","net-002"],handsOn:{task:[0,1]}});
  });
  it("newest code wins and its pass status stays attached to that exact source",()=>{
    const a={...emptyState(),codeDrafts:{"task:java":{code:"new",updatedAt:20,passed:false}}},b={...emptyState(),codeDrafts:{"task:java":{code:"old",updatedAt:10,passed:true}}};
    expect(mergeProgress(a,b).codeDrafts["task:java"]).toEqual(a.codeDrafts["task:java"]);
  });
  it("malformed cloud data and old saves receive safe defaults",()=>{
    expect(decodeCloudState({bad:true})).toEqual(emptyState());
    expect(parseState(JSON.stringify({version:1,codeDrafts:{"bad:key":{code:"x",updatedAt:1},"ok:java":{code:"x",updatedAt:"bad"}}})).codeDrafts).toEqual({});
    expect(hasProgress(emptyState())).toBe(false);
  });
  it("isolates guest and distinct accounts by local persistence key",()=>{
    expect(scopeKey(null)).not.toBe(scopeKey("alice"));expect(scopeKey("alice")).not.toBe(scopeKey("bob"));
  });
  it("preserves unbookmarks and unchecked checklist items on normal sync",()=>{
    const base={...emptyState(),bookmarks:["net-001"],handsOn:{task:[0,1]}};
    const local={...base,bookmarks:[],handsOn:{task:[1]}};
    expect(reconcileProgress(local,base,base)).toMatchObject({bookmarks:[],handsOn:{task:[1]}});
  });
  it("keeps an independent new attempt made on a second device",()=>{
    const base=emptyState(),local={...base,sessions:[session("local")]},remote={...base,sessions:[session("remote")]};
    expect(reconcileProgress(local,remote,base).sessions.map(s=>s.id).sort()).toEqual(["local","remote"]);
  });
  it("keeps remote edits when the local field was unchanged",()=>{
    const base=emptyState(),remote={...base,codeDrafts:{"task:csharp":{code:"remote",updatedAt:3,passed:true}}};
    expect(reconcileProgress(base,remote,base).codeDrafts).toEqual(remote.codeDrafts);
  });
  it("resolves simultaneous source edits by timestamp",()=>{
    const base=emptyState(),a={...base,codeDrafts:{"task:java":{code:"a",updatedAt:5,passed:false}}},b={...base,codeDrafts:{"task:java":{code:"b",updatedAt:10,passed:true}}};
    expect(reconcileProgress(a,b,base).codeDrafts["task:java"].code).toBe("b");
  });
  it("preserves new keystrokes typed while a cloud save was in flight",()=>{
    const snapshot={...emptyState(),codeDrafts:{"task:java":{code:"before",updatedAt:5,passed:false}}};
    const current={...snapshot,codeDrafts:{"task:java":{code:"after",updatedAt:6,passed:false}}};
    expect(reconcileProgress(current,snapshot,snapshot).codeDrafts["task:java"].code).toBe("after");
  });
});
