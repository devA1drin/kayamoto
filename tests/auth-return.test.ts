import { describe, it, expect } from "vitest";
import { AUTH_RETURN_KEY, rememberAuthReturn, readAuthReturn, clearAuthReturn } from "../src/lib/auth-return";
function store() { const values = new Map<string,string>(); return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);},removeItem:(key:string)=>{values.delete(key);}}; }
describe("confirmation return path",()=>{
  it("remembers a safe destination across an exact /account callback",()=>{const s=store();rememberAuthReturn(s,"/mock?track=cse",100);expect(readAuthReturn(s,200)).toBe("/mock?track=cse");});
  it.each(["https://evil.invalid","//evil.invalid","/account?next=/mock","/\\evil.invalid"])("never restores an external or looping target %s",path=>{const s=store();rememberAuthReturn(s,path,100);expect(readAuthReturn(s,200)).toBe("/");});
  it("expires after one day",()=>{const s=store();rememberAuthReturn(s,"/daily",100);expect(readAuthReturn(s,86_400_101)).toBeNull();});
  it("clears the destination after returning",()=>{const s=store();rememberAuthReturn(s,"/practice",100);clearAuthReturn(s);expect(readAuthReturn(s,200)).toBeNull();});
  it("tolerates corrupt and unavailable storage",()=>{const s=store();s.setItem(AUTH_RETURN_KEY,"broken");expect(readAuthReturn(s)).toBeNull();const blocked={getItem:()=>{throw Error();},setItem:()=>{throw Error();},removeItem:()=>{throw Error();}};expect(()=>rememberAuthReturn(blocked,"/mock")).not.toThrow();expect(readAuthReturn(blocked)).toBeNull();expect(()=>clearAuthReturn(blocked)).not.toThrow();});
});
