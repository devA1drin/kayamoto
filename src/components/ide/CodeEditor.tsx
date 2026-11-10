"use client";
import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { syntaxHighlighting, defaultHighlightStyle, StreamLanguage } from "@codemirror/language";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { csharp } from "@codemirror/legacy-modes/mode/clike";
import type { RunLanguage } from "@/lib/storage";

export default function CodeEditor({ value, language, onChange }: { value: string; language: RunLanguage; onChange: (text: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const change = useRef(onChange);
  const programmatic = useRef(false);
  const view = useRef<EditorView | null>(null);
  useEffect(() => { change.current = onChange; }, [onChange]);
  useEffect(() => {
    if (!host.current) return;
    const mode = language === "java" ? java() : language === "csharp" ? StreamLanguage.define(csharp) : language === "python" ? python() : javascript();
    const editor = new EditorView({ parent: host.current, state: EditorState.create({ doc: value, extensions: [
      lineNumbers(), history(), drawSelection(), highlightActiveLine(), syntaxHighlighting(defaultHighlightStyle), mode,
      keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]), EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": `${language} source code`, spellcheck: "false" }),
      EditorView.updateListener.of(update => { if (update.docChanged && !programmatic.current) change.current(update.state.doc.toString()); }),
      EditorView.theme({ "&": { color: "#e2e8dc", backgroundColor: "#18262c", fontSize: "14px" }, ".cm-content": { fontFamily: "var(--font-mono)", minHeight: "320px", padding: "12px 0" }, ".cm-gutters": { backgroundColor: "#152127", color: "#8aa2a3", borderRight: "1px solid #48616b" }, ".cm-activeLine": { backgroundColor: "#ffffff08" }, ".cm-cursor": { borderLeftColor: "#e4b266" }, "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "#43616f !important" } }, { dark: true }),
    ] }) });
    view.current = editor;
    return () => { editor.destroy(); view.current = null; };
    // A keyed parent remounts for language/reset; keystrokes stay in this editor instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);
  useEffect(() => {
    const editor = view.current;
    if(editor && editor.state.doc.toString() !== value) {
      programmatic.current = true;
      editor.dispatch({ changes: { from:0, to:editor.state.doc.length, insert:value } });
      programmatic.current = false;
    }
  },[value]);
  return <div ref={host} />;
}
