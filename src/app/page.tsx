import Link from "next/link";
import { Suspense } from "react";
import NewsStrip from "@/components/news/NewsStrip";
import SiteCounters from "@/components/SiteCounters";
import QuickStart from "@/components/QuickStart";
import { ResumeBanner, ReviewLedger, TrackRecordCell } from "@/components/desk/DeskLocal";
import styles from "@/components/desk/Desk.module.css";
import { Seal } from "@/components/marks";
import { handsOnTasks } from "@/content/handson";
import { cseFormat, dictFacts, LAST_VERIFIED } from "@/content/sources";
import { getSubject, getTrack } from "@/content/taxonomy";
import { questionsForTrack } from "@/lib/bank";
import { formatIsoDate } from "@/lib/format";

const pro = getTrack("cse-pro");
const sub = getTrack("cse-sub");
const dict = getTrack("dict");
const proLevel = cseFormat.levels.find((l) => l.track === "cse-pro")!;
const subLevel = cseFormat.levels.find((l) => l.track === "cse-sub")!;

export default function DeskPage() {
  return (
    <div className={styles.desk}>
      <header className={styles.head}>
        <div className={styles.headMain}>
          <p className="control">Form CC-00 · Examinee&apos;s study desk</p>
          <h1 className={styles.title}>
            Three exams.
            <br />
            One desk to review for them.
          </h1>
          <p className="lede">
            Notes for every subject, short sets with explanations, and full-length timed mocks for the Career
            Service Examination — plus written and hands-on practice for the DICT ICT Proficiency exam.
          </p>
        </div>
        <dl className={styles.slip} aria-label="About this reviewer">
          <div>
            <dt>Facts checked</dt>
            <dd>{formatIsoDate(LAST_VERIFIED)}</dd>
          </div>
          <div>
            <dt>Practice items</dt>
            <dd className="num">Written for this site</dd>
          </div>
          <div>
            <dt>Your data</dt>
            <dd>This browser only</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <span className="stamp">Unofficial</span>
            </dd>
          </div>
        </dl>
      </header>

      <SiteCounters />
      <ResumeBanner />

      <section aria-labelledby="booklets-h" className={styles.booklets}>
        <h2 id="booklets-h" className="visually-hidden">
          Choose an exam
        </h2>

        {/* CSE Professional: a formal ink-blue booklet cover */}
        <article className={styles.proCover} data-track="cse-pro" aria-labelledby="pro-h">
          <div className={styles.proTop}>
            <p className={styles.coverControl}>Booklet P · Second level</p>
            <Seal top="CAREER SERVICE" bottom="PROFESSIONAL" center="II" size={92} />
          </div>
          <h3 id="pro-h" className={styles.proTitle}>
            <Link href={`/tracks/${pro.slug}`}>
              CSE
              <br />
              Professional
            </Link>
          </h3>
          <dl className={styles.proFacts}>
            <div>
              <dt>Scored</dt>
              <dd className="num">{proLevel.testProper}</dd>
            </div>
            <div>
              <dt>+ EDQ</dt>
              <dd className="num">{proLevel.edq}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{proLevel.timeLimit}</dd>
            </div>
          </dl>
          <p className={styles.coverRecord}>
            Your record: <TrackRecordCell track="cse-pro" />
          </p>
          <div className={styles.coverActions}>
            <Link className={styles.coverBtn} href={`/tracks/${pro.slug}`}>
              Open booklet
            </Link>
            <QuickStart track="cse-pro" count={10} className={styles.coverBtnQuiet}>
              Quick 10
            </QuickStart>
            <Link className={styles.coverBtnQuiet} href="/mock#cse-pro-h">
              Full mock
            </Link>
          </div>
        </article>

        {/* CSE Subprofessional: an index card with a tab */}
        <article className={styles.subCard} data-track="cse-sub" aria-labelledby="sub-h">
          <span className={styles.subTab} aria-hidden="true">
            CSE · S
          </span>
          <div className={styles.subBody}>
            <p className={styles.subKicker}>First level · clerical</p>
            <h3 id="sub-h" className={styles.subTitle}>
              <Link href={`/tracks/${sub.slug}`}>CSE Subprofessional</Link>
            </h3>
            <p className={styles.subLine}>
              <span className="num">{subLevel.testProper}</span> scored + <span className="num">{subLevel.edq}</span>{" "}
              EDQ · {subLevel.timeLimit}
            </p>
            <p className={styles.subLine}>Adds {getSubject("clerical").title}: filing and spelling.</p>
            <p className={styles.subLine}>
              Record: <TrackRecordCell track="cse-sub" />
            </p>
            <div className="row">
              <Link className="btn btn--small" href={`/tracks/${sub.slug}`}>
                Open the drawer
              </Link>
              <QuickStart track="cse-sub" count={10} className="btn btn--quiet btn--small">
                Quick 10
              </QuickStart>
              <Link className="btn btn--quiet btn--small" href="/mock#cse-sub-h">
                Full mock
              </Link>
            </div>
          </div>
        </article>

        {/* DICT: a terminal-style panel on graph paper */}
        <article className={styles.dictTerm} data-track="dict" aria-labelledby="dict-h">
          <div className={styles.termBar} aria-hidden="true">
            <span>ict-proficiency</span>
            <span>2023 guidance</span>
          </div>
          <div className={styles.termBody}>
            <h3 id="dict-h" className={styles.termTitle}>
              <Link href={`/tracks/${dict.slug}`}>DICT ICT Proficiency</Link>
            </h3>
            <ol className={styles.termStages}>
              {dictFacts.stages.map((s, i) => (
                <li key={s.name}>
                  <span className={styles.termPrompt} aria-hidden="true">
                    {i + 1}&gt;
                  </span>{" "}
                  {s.name}
                </li>
              ))}
            </ol>
            <p className={styles.termNote}>Item count and time limit: not verified. Confirm with DICT.</p>
            <p className={styles.termNote}>
              {questionsForTrack("dict").length} written items · {handsOnTasks.length} hands-on briefs · record:{" "}
              <TrackRecordCell track="dict" />
            </p>
            <div className={styles.termActions}>
              <Link className={styles.termBtn} href={`/tracks/${dict.slug}`}>
                open track
              </Link>
              <QuickStart track="dict" count={10} className={styles.termBtnQuiet}>
                quick 10
              </QuickStart>
              <Link className={styles.termBtnQuiet} href="/hands-on">
                hands-on briefs
              </Link>
            </div>
          </div>
        </article>
      </section>

      <Suspense fallback={null}><NewsStrip /></Suspense>

      <div className={styles.lower}>
        <section aria-labelledby="queue-h" className={styles.queue}>
          <div className="section-head">
            <h2 id="queue-h">Review queue</h2>
            <Link className="small" href="/history">
              All history
            </Link>
          </div>
          <ReviewLedger />
        </section>

        <section aria-labelledby="plan-h" className={styles.instructions}>
          <h2 id="plan-h" className={styles.instrTitle}>
            Instructions to the examinee
          </h2>
          <ol className={styles.plan}>
            <li>
              <strong>Read one subject&apos;s notes.</strong> Each lesson has rules, worked examples and common
              traps.
            </li>
            <li>
              <strong>Do a 10-item set on that subject.</strong> Untimed first; aim for understanding.
            </li>
            <li>
              <strong>Read every explanation,</strong> including for items you got right. A lucky guess is still a
              gap.
            </li>
            <li>
              <strong>Retry your mistakes a day later,</strong> then move to timed sets at the official pace and a
              full-length mock.
            </li>
          </ol>
        </section>
      </div>
    </div>
  );
}
