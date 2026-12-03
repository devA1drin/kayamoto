"use client";
import { T } from "@/components/features/LanguageProvider";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { applyPrefs, defaultPrefs, parsePrefs, PREFS_EVENT, PREFS_KEY, type DisplayPrefs } from "@/lib/prefs";

function subscribe(cb: () => void) { window.addEventListener("storage", cb); window.addEventListener(PREFS_EVENT, cb); return () => { window.removeEventListener("storage", cb); window.removeEventListener(PREFS_EVENT, cb); }; }
let cachedRaw: string | null | undefined; let cached: DisplayPrefs = defaultPrefs;
function snapshot(): DisplayPrefs { let raw: string | null = null; try { raw = localStorage.getItem(PREFS_KEY); } catch {} if (raw !== cachedRaw) { cachedRaw = raw; cached = parsePrefs(raw); } return cached; }
export function useDisplayPrefs(): [DisplayPrefs, (patch: Partial<DisplayPrefs>) => void] {
  const prefs = useSyncExternalStore(subscribe, snapshot, () => defaultPrefs);
  const set = (patch: Partial<DisplayPrefs>) => { const next = { ...snapshot(), ...patch }; try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch {} applyPrefs(next); window.dispatchEvent(new Event(PREFS_EVENT)); };
  return [prefs, set];
}

function Choice<K extends keyof DisplayPrefs>({ name, legend, value, options, onPick }: { name: K; legend: string; value: DisplayPrefs[K]; options: { v: DisplayPrefs[K]; label: string }[]; onPick: (patch: Partial<DisplayPrefs>) => void }) {
  return <fieldset className="display-group"><legend><T text={legend}/></legend><div className="display-seg">{options.map((o) => <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onPick({ [name]: o.v } as Partial<DisplayPrefs>)}><T text={o.label}/></button>)}</div></fieldset>;
}

/** Masthead "Display" menu: light/dark/auto glass theme plus reading-comfort settings. */
export default function DisplayControls() {
  const [prefs, set] = useDisplayPrefs();
  const [open, setOpen] = useState(false);
  const id = useId(); const wrap = useRef<HTMLDivElement>(null); const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    applyPrefs(prefs);
    if (prefs.theme !== "auto" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyPrefs(prefs);
    mq.addEventListener("change", follow);
    return () => mq.removeEventListener("change", follow);
  }, [prefs]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const click = (e: PointerEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", key); window.addEventListener("pointerdown", click);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", click); };
  }, [open]);
  return <div className="display-controls" ref={wrap}>
    <button ref={button} type="button" className="display-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}><span aria-hidden="true">◐</span> <T text="Display"/></button>
    {open && <div id={id} className="display-panel" role="group" aria-label="Display settings">
      <Choice name="theme" legend="Theme" value={prefs.theme} onPick={set} options={[{ v: "light", label: "Light" }, { v: "dark", label: "Dark" }, { v: "auto", label: "Auto (system)" }]}/>
      <Choice name="size" legend="Text size" value={prefs.size} onPick={set} options={[{ v: "normal", label: "Normal" }, { v: "large", label: "Large" }, { v: "xlarge", label: "Extra large" }]}/>
      <Choice name="spacing" legend="Line spacing" value={prefs.spacing} onPick={set} options={[{ v: "normal", label: "Normal" }, { v: "relaxed", label: "Relaxed" }]}/>
      <Choice name="font" legend="Reading font" value={prefs.font} onPick={set} options={[{ v: "default", label: "Default" }, { v: "readable", label: "Easy-read" }]}/>
      <p className="display-note"><T text="Easy-read uses Atkinson Hyperlegible with wider letter and word spacing, which many readers with dyslexia or low vision find easier. Saved on this device only."/></p>
      <button type="button" className="btn btn--small" onClick={() => set(defaultPrefs)}><T text="Reset display"/></button>
    </div>}
  </div>;
}
