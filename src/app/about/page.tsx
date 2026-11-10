import type { Metadata } from "next";
import Link from "next/link";
import DataControls from "@/components/DataControls";
import { handsOnTasks } from "@/content/handson";
import { lessons } from "@/content/lessons";
import { questionBank } from "@/lib/bank";
import { LAST_VERIFIED } from "@/content/sources";

export const metadata: Metadata = { title: "About and your data" };

export default function AboutPage() {
  return (
    <div className="page">
      <header className="form-head">
        <div className="form-head__control">
          <span className="control">Form CC-10 · About this reviewer</span>
          <span className="control">Facts rev. {LAST_VERIFIED}</span>
        </div>
        <div className="form-head__body">
        <p className="eyebrow">Reference</p>
        <h1>About this reviewer</h1>
        <p className="lede">
          Kaya Mo ’To is an independent study aid for Filipino reviewees preparing for the Career Service
          Examination and the DICT ICT Proficiency examination.
        </p>
      </div>
      </header>

      <section className="section prose" aria-labelledby="what-h">
        <h2 id="what-h">What is here, and what is not</h2>
        <ul>
          <li>
            {questionBank.length} hand-written practice items, {lessons.length} subject notes and{" "}
            {handsOnTasks.length} hands-on programming briefs. All are original. None are actual or leaked CSC or
            DICT questions — reproducing those is prohibited, and we do not try.
          </li>
          <li>
            Exam formats and coverage come from the documents listed on the <Link href="/sources">Sources</Link>{" "}
            page, each with the date we last checked it. Where a fact could not be verified, the site says so.
          </li>
          <li>
            The full-length CSE mock has the official number of scored items (150 or 145) and the official time
            limit, with no repeated items. Its subject mix is our own, because CSC does not publish one, and it
            does not reproduce the unscored EDQ questionnaire.
          </li>
          <li>
            The hands-on workbench can run sample code through Judge0 with your consent. Its full rubrics
            and self-checks remain for honest self-assessment only.
          </li>
          <li>
            Kaya Mo ’To is not affiliated with or endorsed by the Civil Service Commission or the Department of
            Information and Communications Technology. Always rely on their official announcements for schedules,
            fees and requirements.
          </li>
        </ul>
      </section>

      <section className="section" aria-labelledby="data-h">
        <div className="section-head">
          <h2 id="data-h">Your data</h2>
        </div>
        <div className="prose" style={{ maxWidth: "64ch" }}>
          <p>
            Guest sets, answers, bookmarks, hands-on checklists and code drafts are saved in this
            browser&apos;s local storage, on this device only. They are not uploaded or synced. Clearing your
            browser data, using a private window, or switching devices will not carry them over.
          </p>
          <p>Optional accounts use Supabase Auth and private, row-protected cloud progress. Guest work is only merged after you choose. The hands-on workbench sends source, sample input and fixture files to the free shared Judge0 CE service only when you consent and run. Do not include secrets or personal data.</p>
          <p>The public visitor register uses a random browser ID kept on this device. Only its SHA-256 hash and the Manila calendar day are saved in Supabase, once per browser per day. No IP address, user agent, page history, email or account ID is saved in that register. Clearing browser storage or changing browsers counts as a new visitor. Public account counts include unconfirmed signups and exclude deleted accounts; no account details are exposed.</p>
        </div>
        <div style={{ marginTop: "var(--space-5)" }}>
          <DataControls />
        </div>
      </section>
    </div>
  );
}
