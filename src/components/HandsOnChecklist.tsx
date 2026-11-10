"use client";
import { T } from "@/components/features/LanguageProvider";


import { toggleHandsOnCheck } from "@/lib/storage";
import { updateState, useHydrated, useStoredState } from "@/lib/store";

export function HandsOnProgress({ taskId, total }: { taskId: string; total: number }) {
  const state = useStoredState();
  const hydrated = useHydrated();
  if (!hydrated) return <span className="small muted"><T text="…"/></span>;
  const done = (state.handsOn[taskId] ?? []).filter((i) => i < total).length;
  return (
    <span className="small muted num">
      <T text={done ? `${done} of ${total} self-checks ticked` : "Not started"}/>
    </span>
  );
}

export default function HandsOnChecklist({ taskId, items }: { taskId: string; items: string[] }) {
  const state = useStoredState();
  const hydrated = useHydrated();
  const checked = new Set(state.handsOn[taskId] ?? []);
  const done = items.filter((_, i) => checked.has(i)).length;
  return (
    <div className="stack">
      <ul className="stack-sm" style={{ listStyle: "none", padding: 0 }}>
        {items.map((text, i) => (
          <li key={text}>
            <label className="check">
              <input
                type="checkbox"
                disabled={!hydrated}
                checked={checked.has(i)}
                onChange={() => updateState((s) => toggleHandsOnCheck(s, taskId, i))}
              />
              <span>{text}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="small muted num" aria-live="polite">
        <T text={hydrated ? `${done} of ${items.length} ticked · saved in this browser` : "Loading saved checks…"}/>
      </p>
    </div>
  );
}
