"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { authErrorMessage } from "@/lib/auth-feedback";
import { cleanCallbackUrl, completeEmailCallback, hasEmailCallback } from "@/lib/auth-callback";
import { pullProgress, pushProgress } from "@/lib/account-sync";
import { emptyState, parseState, STORAGE_KEY, type StoredState } from "@/lib/storage";
import { hasProgress, mergeProgress, reconcileProgress, scopeKey } from "@/lib/sync";
import { readCurrentState, setStorageScope, subscribeState, updateState } from "@/lib/store";

interface AccountContext {
  user: User | null;
  ready: boolean;
  username: string | null;
  refreshProfile: () => Promise<void>;
  confirmation: { state: "confirmed" | "error"; message: string } | null;
  configured: boolean;
  status: string;
  mergePending: boolean;
  chooseMerge: (merge: boolean) => void;
  syncNow: () => Promise<void>;
}
const Context = createContext<AccountContext>({ user:null, ready:false, username:null, refreshProfile:async()=>{}, confirmation:null, configured:false, status:"Sign in required for practice", mergePending:false, chooseMerge:()=>{}, syncNow:async()=>{} });
export const useAccount = () => useContext(Context);

export default function AccountProvider({ children }: { children: React.ReactNode }) {
  const [ready,setReady]=useState(false);
  const [username,setUsername]=useState<string|null>(null);
  const refreshProfile=async()=>{const client=getSupabase();if(!client)return;const {data:{user}}=await client.auth.getUser();if(!user){setUsername(null);return;}const {data}=await client.from("profiles").select("username").eq("id",user.id).maybeSingle();if(active.current===user.id)setUsername(data?.username??null);};
  const [user,setUser]=useState<User|null>(null);
  const [confirmation,setConfirmation]=useState<AccountContext["confirmation"]>(null);
  const callback=useRef<Promise<AccountContext["confirmation"]> | null>(null);
  const [status,setStatus]=useState("Sign in to start practice · public lessons are open");
  const [mergePending,setMergePending]=useState(false);
  const active=useRef<string|null|undefined>(undefined);
  const sync=useRef<() => Promise<void>>(async()=>{});
  const guest=useRef<StoredState>(emptyState());
  const configured=!!(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
  useEffect(()=>{
    const client=getSupabase();
    if(!client) return;
    let generation=0, disposed=false;
    let unsubscribeStore: (()=>void)|undefined;
    let timer: ReturnType<typeof setTimeout>|undefined;
    const activate=async(next: User|null)=>{
      if(disposed || active.current===(next?.id ?? null)) return;
      const run=++generation; active.current=next?.id ?? null;
      unsubscribeStore?.(); clearTimeout(timer);
      setUser(next); setReady(true); setMergePending(false);
      if(next)void refreshProfile();else setUsername(null);
      sync.current=async()=>{};
      setStorageScope(next?.id ?? null);
      if(!next) { setStatus("Sign in to start practice · public lessons are open"); return; }
      guest.current=parseState(window.localStorage.getItem(STORAGE_KEY));
      setMergePending(hasProgress(guest.current) && !window.localStorage.getItem(`kaya:merge-choice:${next.id}`));
      setStatus("Loading account progress…");
      let base=emptyState();
      let queue=Promise.resolve();
      let applying=false;
      const send=()=> {
        queue=queue.catch(()=>{}).then(async()=>{
          if(disposed || run!==generation) return;
          setStatus("Saving account…");
          const snapshot=readCurrentState();
          try {
            const saved=await pushProgress(client,next.id,snapshot,base);
            if(disposed || run!==generation) return;
            base=saved;
            window.localStorage.setItem(`${scopeKey(next.id)}:sync-base`,JSON.stringify(saved));
            // Reconcile edits made while the request was in flight, rather than overwrite them.
            const latest=reconcileProgress(readCurrentState(),saved,snapshot);
            if(JSON.stringify(latest)!==JSON.stringify(readCurrentState())) { applying=true; updateState(()=>latest); applying=false; }
            setStatus("Account synced");
          } catch { if(run===generation && !disposed) setStatus("Sync paused. Your local copy is safe; check your connection and retry from Account."); }
        });
        return queue;
      };
      sync.current=send;
      try {
        const cloud=await pullProgress(client,next.id);
        if(disposed || run!==generation) return;
        base=cloud;
        const previousBase=parseState(window.localStorage.getItem(`${scopeKey(next.id)}:sync-base`));
        updateState(local=>reconcileProgress(local,cloud,previousBase));
        setStatus("Account loaded · saving changes");
      } catch {
        if(disposed || run!==generation) return;
        setStatus("Account unavailable. Check your connection and try again. Your local copy is safe.");
      }
      if(disposed || run!==generation) return;
      unsubscribeStore=subscribeState(()=>{ if(applying) return; clearTimeout(timer); timer=setTimeout(send,1200); });
      await send();
    };
    const { data:{ subscription } }=client.auth.onAuthStateChange((event,session)=>{
      if (event === "SIGNED_OUT") setConfirmation(null);
      void Promise.resolve().then(()=>activate(session?.user ?? null));
    });
    const url = new URL(window.location.href);
    if (hasEmailCallback(url)) {
      // Reuse the promise across Strict Mode's effect replay; one-time links must not be consumed twice.
      callback.current ??= completeEmailCallback(client.auth, url)
        .then(() => ({ state: "confirmed" as const, message: "Email confirmed, you're signed in." }))
        .catch(error => ({ state: "error" as const, message: authErrorMessage(error, "callback") }))
        .finally(() => { if (window.location.href === url.href) window.history.replaceState(window.history.state, "", cleanCallbackUrl(url)); });
    }
    void (async () => {
      if (callback.current) {
        const result = await callback.current;
        if (!disposed) setConfirmation(result);
      }
      const { data } = await client.auth.getSession();
      if (!disposed) await activate(data.session?.user ?? null);
    })().catch(() => { if (!disposed) setStatus("Account unavailable. Your local copy is safe; please try again."); });
    const onOnline=()=>{ void sync.current(); };
    window.addEventListener("online",onOnline);
    return ()=>{ disposed=true; generation++; active.current=undefined; subscription.unsubscribe(); unsubscribeStore?.(); clearTimeout(timer); window.removeEventListener("online",onOnline); };
  },[]);
  function chooseMerge(merge: boolean) {
    if(!user) return;
    if(merge) updateState(local=>mergeProgress(local,guest.current));
    window.localStorage.setItem(`kaya:merge-choice:${user.id}`,merge ? "merged" : "skipped");
    setMergePending(false);
    void sync.current();
  }
  return <Context value={{ user,ready,username,refreshProfile,confirmation,configured,status,mergePending,chooseMerge,syncNow:()=>sync.current() }}>{children}</Context>;
}
