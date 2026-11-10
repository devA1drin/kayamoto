"use client";
import { T, translate, useLanguage } from "@/components/features/LanguageProvider";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HandsOnFile } from "@/content/types";
import { languages, outputMatches, runCode, type RunResult } from "@/lib/code-runner";
import { readStorageScope, updateState, useHydrated, useStoredState } from "@/lib/store";
import type { RunLanguage } from "@/lib/storage";
import styles from "./ide.module.css";
import { useAccount } from "@/components/account/AccountProvider";
const CodeEditor = dynamic(() => import("./CodeEditor"), { ssr: false, loading: () => <p><T text="Loading editor…"/></p> });

interface Props { taskId: string; sampleInput: string; sampleOutput: string; fixtures: HandsOnFile[]; database: boolean }
export default function HandsOnIDE(props: Props) {
  const { user } = useAccount();
  if(!user)return <section className="feature-card"><h2><T text="Sign up to start coding practice"/></h2><p><T text="Read the task freely. An account is required before editing and running a solution. Code runs also need an internet connection."/></p><Link className="btn btn--primary" href={`/account?next=${encodeURIComponent(`/hands-on/${props.taskId}`)}`}><T text="Sign up or sign in"/></Link></section>;
  return <Workbench key={`${props.taskId}:${user?.id ?? "guest"}`} {...props} />;
}
function Workbench({ taskId, sampleInput, sampleOutput, fixtures, database }: Props) {
  const {lang}=useLanguage();
  const state = useStoredState();
  const ready = useHydrated();
  const [language, setLanguage] = useState<RunLanguage>("java");
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const code = state.codeDrafts[`${taskId}:${language}`]?.code ?? languages[language].starter;
  useEffect(() => () => controller.current?.abort(), []);
  function stop() { controller.current?.abort(); controller.current = null; setRunning(false); }
  function save(value: string) {
    stop(); setResult(null); setError("");
    updateState(s => ({ ...s, codeDrafts: { ...s.codeDrafts, [`${taskId}:${language}`]: { code: value, updatedAt: Date.now(), passed: false } } }));
  }
  async function run() {
    const scope = readStorageScope();
    const current = new AbortController(); controller.current = current;
    setRunning(true); setResult(null); setError("");
    const timeout = setTimeout(() => current.abort(), 30000);
    try {
      const r = await runCode(language, code, sampleInput, fixtures, current.signal);
      if (current.signal.aborted || scope !== readStorageScope()) return;
      setResult(r);
      updateState(s => ({ ...s, codeDrafts: { ...s.codeDrafts, [`${taskId}:${language}`]: { code, updatedAt: Date.now(), passed: r.accepted && outputMatches(r.stdout, sampleOutput) } } }));
    } catch (e) { if (controller.current === current) setError(e instanceof Error && e.name !== "AbortError" ? e.message : "Run stopped or timed out. Your source is still saved."); }
    finally { clearTimeout(timeout); if (controller.current === current) { setRunning(false); controller.current = null; } }
  }
  const passed = result?.accepted && outputMatches(result.stdout, sampleOutput);
  return <section className={styles.lab} aria-labelledby="ide-h">
    <header className={styles.bar}><h2 id="ide-h"><T text="$ hands-on / workbench"/></h2><span><T text="CODE → RUN → COMPARE"/></span></header>
    <p><T text="Write your solution here. Java and C# are exam-language practice; Python and JavaScript are optional extras, not DICT language guidance."/></p>
    <div className={styles.controls}>
      <label><T text="Source language "/><select value={language} onChange={e => { stop(); setResult(null); setError(""); setLanguage(e.target.value as RunLanguage); }}>{Object.entries(languages).map(([key, lang]) => <option key={key} value={key}>{lang.label}</option>)}</select></label>
      <span className="control">{languages[language].file}<T text=" · autosaved on this device"/><T text={state.codeDrafts[`${taskId}:${language}`]?.passed ? " · sample passed" : ""}/></span>
    </div>
    {ready ? <CodeEditor key={`${taskId}:${language}:${revision}`} value={code} language={language} onChange={save} /> : <p><T text="Opening saved source…"/></p>}
    <p className={styles.note}><T text="Free shared Judge0 CE runner · source, sample stdin and fixture files are sent to ce.judge0.com only when you run. Do not enter secrets or personal information. Availability and quotas are not guaranteed. 3 CPU seconds / 8 wall seconds / 128 MB per run; first compilation may take longer."/></p>
    {database && <p className={styles.warning}><T text="Database exercises may require SQLite drivers unavailable in this shared sandbox. You can still edit and save; use the local setup in the spec for database integration. No pass is claimed when compilation fails."/></p>}
    {fixtures.length > 0 && <p className={styles.note}><T text="Given fixture files are included in the run. The check compares stdout only; generated files, persistence and the full rubric still need your own review."/></p>}
    <label className={styles.consent}><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /><T text=" Allow this run to send my code and sample data to Judge0."/></label>
    <div className={styles.controls}>
      <button className="btn btn--primary" disabled={!ready || !consent || running} onClick={run}><T text={running ? "Running…" : "Run sample test"}/></button>
      {running && <button className="btn" onClick={stop}><T text="Stop waiting"/></button>}
      <button className="btn btn--quiet" onClick={() => { if (window.confirm(translate("Replace this language’s saved code with the starter?",lang))) { save(languages[language].starter); setRevision(v => v + 1); } }}><T text="Reset to starter"/></button>
    </div>
    <div role="status" aria-live="polite"><T text={error || (result ? `${passed ? "PASS" : "FAIL"} · ${translate("Sample 1",lang)} · ${result.status}` : "Sample 1 · not run. Passing a sample is not full rubric grading.")}/></div>
    <div className={styles.tests}><div><h3><T text="stdin · sample 1"/></h3><pre>{sampleInput}</pre></div><div><h3><T text="Expected stdout"/></h3><pre>{sampleOutput}</pre></div><div><h3><T text="Actual stdout"/></h3><pre>{result?.stdout ?? "—"}</pre></div></div>
    {result?.diagnostics && <div><h3><T text="Compiler / runtime diagnostics"/></h3><pre className={styles.diagnostics}>{result.diagnostics}</pre></div>}
  </section>;
}
