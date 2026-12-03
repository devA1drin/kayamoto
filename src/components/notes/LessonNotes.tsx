"use client";
import { T, translate, useLanguage } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_HIGHLIGHTS, MAX_NOTE_CHARS, saveNote } from "@/lib/storage";
import { updateState, useHydrated, useStoredState } from "@/lib/store";

declare global { interface Window { Highlight?: new (...ranges: Range[]) => unknown } }
type HighlightRegistry = { set(name: string, h: unknown): void; delete(name: string): void };

/** Marks every saved passage inside the lesson article using the CSS Custom Highlight API (no DOM changes). */
function paintHighlights(subject: string, passages: string[]) {
  const registry = (CSS as unknown as { highlights?: HighlightRegistry }).highlights;
  if (!registry || !window.Highlight) return;
  const root = document.querySelector(`[data-note-scope="${subject}"]`);
  if (!root || !passages.length) { registry.delete("kaya-note"); return; }
  const ranges: Range[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement?.closest("[data-notes-panel],.term-tip") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  // Whitespace-collapsed copy of the lesson text, with each character mapped back to its DOM position,
  // so a saved passage matches even when it crosses elements or line breaks.
  const map: { node: Text; offset: number }[] = []; let text = "";
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n as Text;
    for (let i = 0; i < t.data.length; i++) {
      const ch = /\s/.test(t.data[i]) ? " " : t.data[i];
      if (ch === " " && (text.endsWith(" ") || !text.length)) continue;
      text += ch; map.push({ node: t, offset: i });
    }
  }
  for (const p of passages) {
    let from = 0;
    for (let at = text.indexOf(p, from); at !== -1 && ranges.length < 200; at = text.indexOf(p, from)) {
      const a = map[at], b = map[at + p.length - 1];
      const r = document.createRange(); r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset + 1); ranges.push(r);
      from = at + p.length;
    }
  }
  registry.set("kaya-note", new window.Highlight(...ranges));
}

/** The current selection's text (whitespace collapsed) when it lies inside this lesson's article, outside the notes panel. */
function selectedLessonText(subject: string): string {
  const sel = window.getSelection(); const scope = document.querySelector(`[data-note-scope="${subject}"]`);
  if (!sel || !scope || !sel.rangeCount || sel.isCollapsed) return "";
  const node = sel.getRangeAt(0).commonAncestorContainer;
  if (!scope.contains(node) || scope.querySelector("[data-notes-panel]")?.contains(node)) return "";
  return sel.toString().replace(/\s+/g, " ").trim();
}

export default function LessonNotes({ subject, title }: { subject: string; title: string }) {
  const state = useStoredState(); const hydrated = useHydrated(); const { lang } = useLanguage();
  const note = state.notes[subject];
  const [draft, setDraft] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const text = draft ?? note?.text ?? "";
  const highlights = useMemo(() => note?.highlights ?? [], [note]);

  useEffect(() => { if (hydrated) paintHighlights(subject, highlights); }, [hydrated, subject, highlights]);
  useEffect(() => () => { (CSS as unknown as { highlights?: HighlightRegistry }).highlights?.delete("kaya-note"); }, []);

  function onType(value: string) {
    setDraft(value); setStatus("Saving…");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { updateState((s) => saveNote(s, subject, { text: value })); setDraft(null); setStatus("Saved on this device. Signed-in notes sync to your private account."); }, 600);
  }
  // Touch browsers can drop the selection when the button is tapped, so remember the last lesson selection.
  const lastPick = useRef<{ text: string; at: number } | null>(null);
  useEffect(() => {
    const onSel = () => { const t = selectedLessonText(subject); if (t) lastPick.current = { text: t, at: Date.now() }; };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, [subject]);
  function addHighlight() {
    const sel = window.getSelection();
    const recent = lastPick.current && Date.now() - lastPick.current.at < 15000 ? lastPick.current.text : "";
    const picked = selectedLessonText(subject) || recent;
    if (!picked) { setStatus("Select a passage in the lesson text first, then press Highlight selection."); return; }
    if (picked.length < 3 || picked.length > 500) { setStatus("Highlights must be 3–500 characters."); return; }
    if (highlights.length >= MAX_HIGHLIGHTS) { setStatus("You have reached 50 highlights for this lesson. Remove one first."); return; }
    updateState((s) => saveNote(s, subject, { highlights: [...highlights, picked] }));
    sel?.removeAllRanges(); lastPick.current = null; setStatus("Highlight saved.");
  }
  const remove = (h: string) => updateState((s) => saveNote(s, subject, { highlights: highlights.filter((x) => x !== h) }));

  return <section className="notes-panel no-print-controls" data-notes-panel aria-labelledby={`notes-${subject}`}>
    <div className="notes-head">
      <h2 id={`notes-${subject}`}><T text="My notes"/></h2>
      <Link className="small" href="/notes"><T text="All my notes"/></Link>
    </div>
    <p className="small muted"><T text="Private to you. Saved in this browser and, when signed in, synced to your account. Select lesson text and press Highlight selection to mark it."/></p>
    <label className="notes-label" htmlFor={`note-${subject}`}><T text="Notes for"/> {title}</label>
    <textarea id={`note-${subject}`} className="notes-text" rows={5} maxLength={MAX_NOTE_CHARS} value={text} disabled={!hydrated} onChange={(e) => onType(e.target.value)} placeholder={translate("Write formulas, reminders or questions to ask…", lang)}/>
    <div className="row">
      <button type="button" className="btn btn--small" onMouseDown={(e) => e.preventDefault()} onClick={addHighlight} disabled={!hydrated}><T text="Highlight selection"/></button>
      <span className="small muted" role="status"><T text={status}/></span>
    </div>
    {highlights.length > 0 && <ul className="notes-highlights" aria-label={translate("Highlighted passages", lang)}>
      {highlights.map((h) => <li key={h}><mark>{h}</mark> <button type="button" className="btn btn--quiet btn--small" onClick={() => remove(h)} aria-label={`${translate("Remove highlight", lang)}: ${h.slice(0, 40)}`}><T text="Remove"/></button></li>)}
    </ul>}
  </section>;
}
