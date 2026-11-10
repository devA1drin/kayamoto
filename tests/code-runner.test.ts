import { describe, it, expect, vi, afterEach } from "vitest";
import { outputMatches, runCode, languages } from "@/lib/code-runner";
afterEach(()=>vi.unstubAllGlobals());
describe("sample runner",()=>{
  it("uses actual examination language runtimes",()=>{expect(languages.java.id).toBe(62);expect(languages.csharp.id).toBe(51);});
  it("normalizes line endings but does not hide meaningful spaces or missing output",()=>{
    expect(outputMatches("42\r\n","42\n")).toBe(true);expect(outputMatches("42 ","42")).toBe(false);expect(outputMatches("","42")).toBe(false);
  });
  it("reports compiler failures honestly",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({status:{id:6,description:"Compilation Error"},compile_output:"bad syntax"}))));
    expect(await runCode("java","bad","",[],new AbortController().signal)).toMatchObject({accepted:false,diagnostics:"bad syntax"});
  });
  it("never runs code on the Vercel server and sends bounded sandbox settings",async()=>{
    const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({status:{id:3,description:"Accepted"},stdout:"42\n"})));
    vi.stubGlobal("fetch",fetch);const result=await runCode("csharp","code","42",[],new AbortController().signal);
    expect(result.accepted).toBe(true);expect(fetch.mock.calls[0][0]).toContain("https://ce.judge0.com/submissions");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({language_id:51,cpu_time_limit:3,wall_time_limit:8,memory_limit:128000});
  });
  it("rejects oversized sources before transmitting",async()=>{
    const fetch=vi.fn();vi.stubGlobal("fetch",fetch);await expect(runCode("java","a".repeat(64001),"",[],new AbortController().signal)).rejects.toThrow("64,000");expect(fetch).not.toHaveBeenCalled();
  });
  it("surfaces shared-service limits without claiming a pass",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response("busy",{status:429})));
    await expect(runCode("java","code","",[],new AbortController().signal)).rejects.toThrow("429");
  });
  it("packages fixtures as an additional-files ZIP",async()=>{
    const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({status:{id:3,description:"Accepted"}})));vi.stubGlobal("fetch",fetch);
    await runCode("java","code","",[{name:"items.csv",content:"a,1"}],new AbortController().signal);
    expect(JSON.parse(fetch.mock.calls[0][1].body).additional_files).toMatch(/^UEsD/);
  });
});
