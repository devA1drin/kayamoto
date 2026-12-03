import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import FormHead from "@/components/FormHead";
import { glossary, type GlossaryTerm } from "@/content/glossary";

export const metadata: Metadata = { title: "Taglish glossary", description: "Plain English definitions with Filipino terms for words used in the CSE and DICT study notes." };
const AREAS: { id: GlossaryTerm["area"]; label: string }[] = [
  { id: "verbal", label: "Verbal ability" }, { id: "numerical", label: "Numerical ability" }, { id: "analytical", label: "Analytical ability" },
  { id: "general", label: "General information" }, { id: "ict", label: "ICT (DICT)" },
];
export default function GlossaryPage() {
  return <div className="page">
    <FormHead form="15" section="Glossary" eyebrow={<T text="Study tools"/>} title={<T text="Taglish glossary"/>} lede={<T text="Short textbook definitions in English with the common Filipino term. In the study notes, dotted-underlined words open these definitions: tap, click, or focus them with the keyboard; Esc closes."/>}/>
    {AREAS.map((a) => <section key={a.id} className="feature-card glossary-area" aria-labelledby={`g-${a.id}`}>
      <h2 id={`g-${a.id}`}><T text={a.label}/></h2>
      <dl className="glossary-list">{glossary.filter((g) => g.area === a.id).map((g) => <div key={g.id} id={g.id}><dt>{g.term}</dt><dd>{g.en}</dd><dd lang="fil" className="muted">{g.fil}</dd></div>)}</dl>
    </section>)}
    <p className="small muted"><T text="General study definitions only, not official exam rules or legal advice."/></p>
  </div>;
}
