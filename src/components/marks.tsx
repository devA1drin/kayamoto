

/**
 * Small print marks used as identity details. Decorative unless a label is given.
 * Kept as plain SVG/markup so they render on the server and print cleanly.
 */

/** Circular seal-style mark with text set around the rim (CSE Professional). */
export function Seal({ top, bottom, center, size = 96 }: { top: string; bottom: string; center: string; size?: number }) {
  const id = `seal-${top.replace(/\W+/g, "")}-${bottom.replace(/\W+/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false" className="seal">
      <defs>
        <path id={`${id}-t`} d="M 16 60 A 44 44 0 0 1 104 60" />
        <path id={`${id}-b`} d="M 12 60 A 48 48 0 0 0 108 60" />
      </defs>
      <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="0.75" />
      <circle cx="60" cy="60" r="31" fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 2.5" />
      <text fontSize="9.5" letterSpacing="2.2" fill="currentColor" fontFamily="var(--font-mono)">
        <textPath href={`#${id}-t`} startOffset="50%" textAnchor="middle">
          {top}
        </textPath>
      </text>
      <text fontSize="9.5" letterSpacing="2.2" fill="currentColor" fontFamily="var(--font-mono)">
        <textPath href={`#${id}-b`} startOffset="50%" textAnchor="middle" dominantBaseline="hanging">
          {bottom}
        </textPath>
      </text>
      <text
        x="60"
        y="69"
        textAnchor="middle"
        fontSize="26"
        fontWeight="700"
        fill="currentColor"
        fontFamily="var(--font-serif)"
      >
        {center}
      </text>
    </svg>
  );
}

/** A short row of answer-sheet bubbles. `filled` is the index to shade, if any. */
export function Bubbles({ letters = ["A", "B", "C", "D"], filled }: { letters?: string[]; filled?: number }) {
  return (
    <span className="bubbles" aria-hidden="true">
      {letters.map((l, i) => (
        <span key={l} className={i === filled ? "bubble bubble--on" : "bubble"}>
          {l}
        </span>
      ))}
    </span>
  );
}

/** Two-digit form number, e.g. 3 -> "03". */
export function formNo(n: number) {
  return String(n).padStart(2, "0");
}
