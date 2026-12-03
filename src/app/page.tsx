
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import WeakDrill from "@/components/features/WeakDrill";
import DailyQuestion from "@/components/features/DailyQuestion";
import SpacedReview from "@/components/features/SpacedReview";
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
          <p className="control"><T text="Form CC-00 · Examinee's study desk"/></p>
          <h1 className={styles.title}><T text=" Three exams. "/><br /><T text=" One desk to review for them. "/></h1>
          <p className="lede"><T text=" Notes for every subject, short sets with explanations, and full-length timed mocks for the Career Service Examination — plus written and hands-on practice for the DICT ICT Proficiency exam. "/></p>
        </div>
        <dl className={styles.slip} aria-label="About this reviewer">
          <div>
            <dt><T text="Facts checked"/></dt>
            <dd>{formatIsoDate(LAST_VERIFIED)}</dd>
          </div>
          <div>
            <dt><T text="Practice items"/></dt>
            <dd className="num"><T text="Written for this site"/></dd>
          </div>
          <div>
            <dt><T text="Your data"/></dt>
            <dd><T text="Private account + local cache"/></dd>
          </div>
          <div>
            <dt><T text="Status"/></dt>
            <dd>
              <span className="stamp"><T text="Unofficial"/></span>
            </dd>
          </div>
        </dl>
      </header>

      <SiteCounters />
      <ResumeBanner />
      <div className="feature-grid"><DailyQuestion compact/><SpacedReview compact/><WeakDrill compact/></div>

      <section aria-labelledby="booklets-h" className={styles.booklets}>
        <h2 id="booklets-h" className="visually-hidden"><T text=" Choose an exam "/></h2>

        {/* CSE Professional: a formal ink-blue booklet cover */}
        <article className={styles.proCover} data-track="cse-pro" aria-labelledby="pro-h">
          <div className={styles.proTop}>
            <p className={styles.coverControl}><T text="Booklet P · Second level"/></p>
            <Seal top="CAREER SERVICE" bottom="PROFESSIONAL" center="II" size={92} />
          </div>
          <h3 id="pro-h" className={styles.proTitle}>
            <Link href={`/tracks/${pro.slug}`}><T text=" CSE "/><br /><T text=" Professional "/></Link>
          </h3>
          <dl className={styles.proFacts}>
            <div>
              <dt><T text="Scored"/></dt>
              <dd className="num">{proLevel.testProper}</dd>
            </div>
            <div>
              <dt><T text="+ EDQ"/></dt>
              <dd className="num">{proLevel.edq}</dd>
            </div>
            <div>
              <dt><T text="Time"/></dt>
              <dd><T text={proLevel.timeLimit}/></dd>
            </div>
          </dl>
          <p className={styles.coverRecord}><T text=" Your record: "/><TrackRecordCell track="cse-pro" />
          </p>
          <div className={styles.coverActions}>
            <Link className={styles.coverBtn} href={`/tracks/${pro.slug}`}><T text=" Open booklet "/></Link>
            <QuickStart track="cse-pro" count={10} className={styles.coverBtnQuiet}><T text=" Quick 10 "/></QuickStart>
            <Link className={styles.coverBtnQuiet} href="/mock#cse-pro-h"><T text=" Full mock "/></Link>
          </div>
        </article>

        {/* CSE Subprofessional: an index card with a tab */}
        <article className={styles.subCard} data-track="cse-sub" aria-labelledby="sub-h">
          <span className={styles.subTab} aria-hidden="true"><T text=" CSE · S "/></span>
          <div className={styles.subBody}>
            <p className={styles.subKicker}><T text="First level · clerical"/></p>
            <h3 id="sub-h" className={styles.subTitle}>
              <Link href={`/tracks/${sub.slug}`}><T text="CSE Subprofessional"/></Link>
            </h3>
            <p className={styles.subLine}>
              <span className="num">{subLevel.testProper}</span><T text=" scored + "/><span className="num">{subLevel.edq}</span><T text={" "}/><T text=" EDQ · "/><T text={subLevel.timeLimit}/>
            </p>
            <p className={styles.subLine}><T text="Adds "/>{getSubject("clerical").title}<T text=": filing and spelling."/></p>
            <p className={styles.subLine}><T text=" Record: "/><TrackRecordCell track="cse-sub" />
            </p>
            <div className="row">
              <Link className="btn btn--small" href={`/tracks/${sub.slug}`}><T text=" Open the drawer "/></Link>
              <QuickStart track="cse-sub" count={10} className="btn btn--quiet btn--small"><T text=" Quick 10 "/></QuickStart>
              <Link className="btn btn--quiet btn--small" href="/mock#cse-sub-h"><T text=" Full mock "/></Link>
            </div>
          </div>
        </article>

        {/* DICT: a terminal-style panel on graph paper */}
        <article className={styles.dictTerm} data-track="dict" aria-labelledby="dict-h">
          <div className={styles.termBar} aria-hidden="true">
            <span><T text="ict-proficiency"/></span>
            <span><T text="2023 guidance"/></span>
          </div>
          <div className={styles.termBody}>
            <h3 id="dict-h" className={styles.termTitle}>
              <Link href={`/tracks/${dict.slug}`}><T text="DICT ICT Proficiency"/></Link>
            </h3>
            <ol className={styles.termStages}>
              {dictFacts.stages.map((s, i) => (
                <li key={s.name}>
                  <span className={styles.termPrompt} aria-hidden="true">
                    {i + 1}<T text="&gt; "/></span><T text={" "}/>
                  {s.name}
                </li>
              ))}
            </ol>
            <p className={styles.termNote}><T text="Item count and time limit: not verified. Confirm with DICT."/></p>
            <p className={styles.termNote}>
              {questionsForTrack("dict").length}<T text=" written items · "/>{handsOnTasks.length}<T text=" hands-on briefs · record:"/><T text={" "}/>
              <TrackRecordCell track="dict" />
            </p>
            <div className={styles.termActions}>
              <Link className={styles.termBtn} href={`/tracks/${dict.slug}`}><T text=" open track "/></Link>
              <QuickStart track="dict" count={10} className={styles.termBtnQuiet}><T text=" quick 10 "/></QuickStart>
              <Link className={styles.termBtnQuiet} href="/hands-on"><T text=" hands-on briefs "/></Link>
            </div>
          </div>
        </article>
      </section>

      <Suspense fallback={null}><NewsStrip /></Suspense>

      <div className={styles.lower}>
        <section aria-labelledby="queue-h" className={styles.queue}>
          <div className="section-head">
            <h2 id="queue-h"><T text="Review queue"/></h2>
            <Link className="small" href="/history"><T text=" All history "/></Link>
          </div>
          <ReviewLedger />
        </section>

        <section aria-labelledby="plan-h" className={styles.instructions}>
          <h2 id="plan-h" className={styles.instrTitle}><T text=" Instructions to the examinee "/></h2>
          <ol className={styles.plan}>
            <li>
              <strong><T text="Read one subject's notes."/></strong><T text=" Each lesson has rules, worked examples and common traps. "/></li>
            <li>
              <strong><T text="Do a 10-item set on that subject."/></strong><T text=" Untimed first; aim for understanding. "/></li>
            <li>
              <strong><T text="Read every explanation,"/></strong><T text=" including for items you got right. A lucky guess is still a gap. "/></li>
            <li>
              <strong><T text="Retry your mistakes a day later,"/></strong><T text=" then move to timed sets at the official pace and a full-length mock. "/></li>
          </ol>
        </section>
      </div>
    </div>
  );
}
