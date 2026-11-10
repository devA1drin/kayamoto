"use client";



import { useId, useRef, useState } from "react";

export interface FilingPanel {
  id: string;
  tab: string;
  label: string;
  content: React.ReactNode;
}

/**
 * Index-tab drawer (WAI-ARIA tabs pattern): arrow keys move between tabs,
 * Home/End jump. Every panel is server-rendered; inactive ones are hidden.
 */
export default function FilingTabs({ panels, className, label }: { panels: FilingPanel[]; className?: string; label: string }) {
  const [active, setActive] = useState(panels[0].id);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const focusAt = (i: number) => {
    const n = (i + panels.length) % panels.length;
    setActive(panels[n].id);
    refs.current[n]?.focus();
  };

  return (
    <div className={className}>
      <div role="tablist" aria-label={label} className="filing-tabs">
        {panels.map((p, i) => {
          const on = p.id === active;
          return (
            <button
              key={p.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-t-${p.id}`}
              aria-selected={on}
              aria-controls={`${base}-p-${p.id}`}
              tabIndex={on ? 0 : -1}
              className="filing-tab"
              onClick={() => setActive(p.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") focusAt(i + 1);
                else if (e.key === "ArrowLeft") focusAt(i - 1);
                else if (e.key === "Home") focusAt(0);
                else if (e.key === "End") focusAt(panels.length - 1);
                else return;
                e.preventDefault();
              }}
            >
              <span className="filing-tab__code" aria-hidden="true">
                {p.tab}
              </span>
              {p.label}
            </button>
          );
        })}
      </div>
      {panels.map((p) => (
        <div
          key={p.id}
          role="tabpanel"
          id={`${base}-p-${p.id}`}
          aria-labelledby={`${base}-t-${p.id}`}
          hidden={p.id !== active}
          tabIndex={0}
          className="filing-panel"
        >
          {p.content}
        </div>
      ))}
    </div>
  );
}
