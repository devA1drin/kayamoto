"use client";
import { T } from "@/components/features/LanguageProvider";


import { useId, useRef, useState } from "react";
import { updateSettings, type CodeLang } from "@/lib/storage";
import { updateState, useStoredState } from "@/lib/store";
import styles from "./handson.module.css";

const LANGS: { id: CodeLang; label: string; file: string; run: string }[] = [
  { id: "java", label: "Java", file: "Main.java", run: "javac Main.java && java Main < sample.in" },
  { id: "csharp", label: "C#", file: "Program.cs", run: "dotnet new console, replace Program.cs, then dotnet run < sample.in" },
];

export default function SolutionReveal({ java, csharp, usesSqlite }: { java: string; csharp: string; usesSqlite: boolean }) {
  const [open, setOpen] = useState(false);
  const state = useStoredState();
  const lang = state.settings.codeLang;
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const code = lang === "java" ? java : csharp;
  const meta = LANGS.find((l) => l.id === lang)!;

  const pick = (l: CodeLang, focus = false) => {
    updateState((s) => updateSettings(s, { codeLang: l }));
    if (focus) tabs.current[LANGS.findIndex((x) => x.id === l)]?.focus();
  };

  return (
    <div className={styles.reveal}>
      {!open ? (
        <div className={styles.revealGate}>
          <p><T text=" Try the whole brief first. The reference is one correct approach, not the only one, and reading it early removes most of the practice value. "/></p>
          <button type="button" className="btn" aria-expanded={false} aria-controls={`${base}-sol`} onClick={() => setOpen(true)}><T text=" Reveal reference solution "/></button>
        </div>
      ) : (
        <div id={`${base}-sol`}>
          <div className={styles.codeBar}>
            <div role="tablist" aria-label="Solution language" className={styles.codeTabs}>
              {LANGS.map((l, i) => (
                <button
                  key={l.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${base}-t-${l.id}`}
                  aria-selected={lang === l.id}
                  aria-controls={`${base}-p`}
                  tabIndex={lang === l.id ? 0 : -1}
                  className={styles.codeTab}
                  onClick={() => pick(l.id)}
                  onKeyDown={(e) => {
                    const n = LANGS.length;
                    const to =
                      e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
                    if (to < 0) return;
                    e.preventDefault();
                    pick(LANGS[to].id, true);
                  }}
                >
                  {l.file}
                </button>
              ))}
            </div>
            <button type="button" className={styles.hide} aria-expanded={true} aria-controls={`${base}-sol`} onClick={() => setOpen(false)}><T text=" Hide solution "/></button>
          </div>
          <div role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t-${lang}`} className={styles.codePanel}>
            <pre className={styles.code} tabIndex={0} aria-label={`${meta.label} reference solution`}>
              <code>{code}</code>
            </pre>
            <p className={styles.codeFoot}>
              <span className="mono"><T text="$ "/>{meta.run}</span>
              <T text={usesSqlite
                ? lang === "java"
                  ? " — add sqlite-jdbc (and slf4j-api) to the classpath."
                  : " — run dotnet add package Microsoft.Data.Sqlite first."
                : null}/>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
