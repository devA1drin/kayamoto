import { glossarySplit, type GlossaryTerm } from "@/content/glossary";
import Term from "./Term";

/** Renders text with the first occurrence of each not-yet-used glossary term as a tooltip button. */
export default function Glossed({ text, used, areas }: { text: string; used: Set<string>; areas?: GlossaryTerm["area"][] }) {
  return <>{glossarySplit(text, used, areas).map((p, i) => typeof p === "string" ? p : <Term key={i} id={p.id}>{p.text}</Term>)}</>;
}
