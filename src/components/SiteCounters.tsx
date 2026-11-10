"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { loadSiteCounts, type SiteCounts, type VisitorStore } from "@/lib/site-counters";
import styles from "./SiteCounters.module.css";
const Context = createContext<SiteCounts | null>(null);
const numbers = new Intl.NumberFormat("en-PH");
export function SiteCountersProvider({ children }: { children: React.ReactNode }) {
  const [counts, setCounts] = useState<SiteCounts | null>(null);
  const request = useRef<Promise<SiteCounts> | null>(null);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    let storage: VisitorStore | null = null;
    try { storage = window.localStorage; } catch { /* Read counts without tracking if storage is blocked. */ }
    let disposed = false;
    request.current ??= loadSiteCounts({ url, key, storage, cryptoApi: window.crypto });
    void request.current.then(data => { if (!disposed) setCounts(data); }).catch(() => { /* Hide on failure. */ });
    return () => { disposed = true; };
  }, []);
  return <Context value={counts}>{children}</Context>;
}
export default function SiteCounters({ compact = false }: { compact?: boolean }) {
  const counts = useContext(Context);
  if (!counts) return null;
  const visitors = numbers.format(counts.unique_visitors), accounts = numbers.format(counts.accounts_created);
  if (compact) return <p className={styles.compact} data-site-counter="footer">{visitors} unique browsers · {accounts} accounts</p>;
  return <aside className={styles.register} aria-label="Reviewer visitor register" data-site-counter="desk" data-visitors={counts.unique_visitors} data-accounts={counts.accounts_created}>
    <p className="control">STUDY DESK · VISITOR REGISTER</p>
    <p className={styles.totals}>Opened by <strong>{visitors}</strong> reviewers · <strong>{accounts}</strong> accounts created</p>
    <p className={styles.note}>{numbers.format(counts.visitors_today)} unique browsers today · Counting since November 10, 2026 (Manila).</p>
    <p className={styles.note}>Visitors are unique browsers, not people. Accounts include unconfirmed signups; deleted accounts are excluded. No IP addresses or user agents are stored in this register.</p>
  </aside>;
}
