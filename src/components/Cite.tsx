
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { sourceById } from "@/content/sources";

/** Inline source reference: "Source: CSC Advisory No. 10, s. 2026". Links to the Sources page entry. */
export default function Cite({ ids, prefix = "Source" }: { ids: string[]; prefix?: string }) {
  const items = ids.map((id) => sourceById(id)).filter((s) => s !== undefined);
  if (!items.length) return null;
  return (
    <p className="small muted">
      {prefix}
      <T text={items.length > 1 ? "s" : ""}/><T text=":"/><T text={" "}/>
      {items.map((s, i) => (
        <span key={s.id}>
          <T text={i > 0 ? "; " : ""}/>
          <Link href={`/sources#${s.id}`}>{shortTitle(s.title)}</Link>
          <T text={s.kind === "secondary-copy" ? " (third-party copy)" : s.kind === "user-provided" ? " (unverified)" : ""}/>
        </span>
      ))}
    </p>
  );
}

function shortTitle(t: string) {
  const cut = t.indexOf(" — ");
  return cut > 0 ? t.slice(0, cut) : t;
}
