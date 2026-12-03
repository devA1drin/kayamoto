import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import Link from "next/link";
import FormHead from "@/components/FormHead";
import { lessonFor } from "@/content/lessons";
import { getTrack, subjects } from "@/content/taxonomy";

export const metadata: Metadata = { title: "Printable reviewer packs", description: "One-page subject sheets built from the site's study notes, plus a printable list of your own mistakes." };

export default function PrintIndex() {
  return <div className="page">
    <FormHead form="13" section="Printable packs" eyebrow={<T text="Study tools"/>} title={<T text="Printable reviewer packs"/>} lede={<T text="One-page sheets built only from this site's existing study notes: key points, common traps and one worked example per subject. Print or save as PDF from your browser."/>}/>
    <div className="feature-grid">
      {subjects.filter((s) => lessonFor(s.id)).map((s) => <section key={s.id} className="feature-card">
        <p className="control">{s.tracks.map((t) => getTrack(t).short).join(" / ")}</p>
        <h2>{s.title}</h2>
        <Link className="btn btn--small" href={`/print/${s.id}`}><T text="Open one-page sheet"/></Link>
      </section>)}
      <section className="feature-card">
        <p className="control"><T text="PERSONAL STUDY FILE"/></p>
        <h2><T text="My mistakes"/></h2>
        <p><T text="Your missed and bookmarked items with the correct answers and explanations. Requires sign-in."/></p>
        <Link className="btn btn--small" href="/review/print"><T text="Open my mistakes sheet"/></Link>
      </section>
    </div>
  </div>;
}
