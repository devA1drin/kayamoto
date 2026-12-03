"use client";
import { useLanguage } from "@/components/features/LanguageProvider";
import { glossaryById } from "@/content/glossary";
import { useEffect, useId, useRef, useState } from "react";

/** Inline glossary term: tap/click or keyboard to open, hover/focus also previews. Esc closes. */
export default function Term({ id, children }: { id: string; children: React.ReactNode }) {
  const g = glossaryById.get(id);
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  // Esc also hides a hover/focus preview until the pointer leaves (WCAG 1.4.13: dismissible without moving).
  const [hushed, setHushed] = useState(false);
  const tip = useId(); const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setHushed(true); } };
    const away = (e: PointerEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", key); window.addEventListener("pointerdown", away);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", away); };
  }, [open]);
  if (!g) return <>{children}</>;
  const first = lang === "fil" ? g.fil : g.en, second = lang === "fil" ? g.en : g.fil;
  return <span className="term" ref={wrap} data-open={open || undefined} data-hushed={hushed || undefined} onPointerLeave={() => setHushed(false)} onBlur={() => setHushed(false)}
    onKeyDown={(e) => { if (e.key === "Escape") { setOpen(false); setHushed(true); } }}>
    <button type="button" className="term-btn" aria-expanded={open} aria-describedby={tip} onClick={() => { setHushed(false); setOpen((v) => !v); }}>{children}</button>
    <span role="tooltip" id={tip} className="term-tip"><strong>{g.term}</strong> {first}<span className="term-alt" lang={lang === "fil" ? "en" : "fil"}>{second}</span></span>
  </span>;
}
