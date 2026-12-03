import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Cite from "@/components/Cite";
import PrintButton from "@/components/print/PrintButton";
import { lessonFor } from "@/content/lessons";
import { LAST_VERIFIED } from "@/content/sources";
import { findSubject, getTrack, subjects } from "@/content/taxonomy";

export function generateStaticParams() { return subjects.filter((s) => lessonFor(s.id)).map((s) => ({ subject: s.id })); }
export async function generateMetadata({ params }: PageProps<"/print/[subject]">): Promise<Metadata> {
  const s = findSubject((await params).subject); return s ? { title: `${s.title} · one-page sheet` } : {};
}

async function Sheet({ params }: { params: PageProps<"/print/[subject]">["params"] }) {
  const subject = findSubject((await params).subject);
  const lesson = subject ? lessonFor(subject.id) : undefined;
  if (!subject || !lesson) notFound();
  const isFil = subject.id === "verbal-fil";
  const example = lesson.examples[0];
  return <div className="page print-sheet" lang={isFil ? "fil" : undefined}>
    <div className="row no-print print-actions"><PrintButton/><Link className="btn btn--quiet" href={`/learn/${subject.id}`}><T text="Back to the full notes"/></Link><Link className="btn btn--quiet" href="/print"><T text="All printable packs"/></Link></div>
    <div className="sheet-head">
      <p className="control">Kaya Mo ’To · {subject.tracks.map((t) => getTrack(t).short).join(" / ")} · <T text="Facts rev. "/>{LAST_VERIFIED}</p>
      <h1>{subject.title}</h1>
      <p className="sheet-summary">{lesson.summary}</p>
    </div>
    <div className="sheet-cols">
      {lesson.sections.map((sec) => <section key={sec.heading} className="sheet-block">
        <h2>{sec.heading}</h2>
        {sec.points?.length ? <ul>{sec.points.map((p) => <li key={p}>{p}</li>)}</ul> : sec.paragraphs?.[0] ? <p>{sec.paragraphs[0]}</p> : null}
        {sec.table && sec.table.rows.length <= 8 ? <table className="sheet-table"><thead><tr>{sec.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{sec.table.rows.map((r) => <tr key={r.join("|")}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table> : null}
      </section>)}
      {lesson.pitfalls.length ? <section className="sheet-block sheet-traps"><h2>{isFil ? "Iwasan" : <T text="Common traps"/>}</h2><ul>{lesson.pitfalls.map((p) => <li key={p}>{p}</li>)}</ul></section> : null}
      {example ? <section className="sheet-block"><h2>{isFil ? "Halimbawa" : <T text="Worked example"/>}</h2><p><strong>{example.problem}</strong></p><ol>{example.steps.map((s) => <li key={s}>{s}</li>)}</ol><p><strong>{isFil ? "Sagot" : <T text="Answer"/>}:</strong> {example.answer}</p></section> : null}
    </div>
    <div className="sheet-foot small"><Cite ids={subject.sourceIds} prefix="Coverage source"/><p><T text="Independent study aid, not a CSC or DICT publication. Summarized from this site's notes; confirm current exam rules with the official sources."/></p></div>
  </div>;
}

export default function PrintSheetPage({ params }: PageProps<"/print/[subject]">) {
  return <Suspense fallback={<div className="page" aria-busy="true"/>}><Sheet params={params}/></Suspense>;
}
