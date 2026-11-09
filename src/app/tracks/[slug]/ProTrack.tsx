import Link from "next/link";
import BasisTag from "@/components/BasisTag";
import Cite from "@/components/Cite";
import QuickStart from "@/components/QuickStart";
import { TrackRecordCell } from "@/components/desk/DeskLocal";
import { formNo, Seal } from "@/components/marks";
import { cseFormat } from "@/content/sources";
import { getSubject, getTrack } from "@/content/taxonomy";
import { questionsForTrack } from "@/lib/bank";
import { officialPaceSec } from "@/lib/quiz";
import styles from "./pro.module.css";

/** CSE Professional — a two-page booklet spread: particulars on the left, coverage index on the right. */
export default function ProTrack() {
  const track = getTrack("cse-pro");
  const level = cseFormat.levels.find((l) => l.track === track.id)!;
  const bankTotal = questionsForTrack(track.id).length;

  return (
    <div className={styles.wrap} data-track="cse-pro">
      <header className={styles.cover}>
        <div className={styles.coverText}>
          <p className={styles.coverControl}>Booklet P · {track.body}</p>
          <h1 className={styles.coverTitle}>Career Service Examination — Professional</h1>
          <p className={styles.coverLede}>{track.summary}</p>
          <div className="row">
            <Link className={styles.goldBtn} href={`/practice?track=${track.id}`}>
              Build a practice set
            </Link>
            <QuickStart track={track.id} count={10} className={styles.lineBtn}>
              Quick 10-item set
            </QuickStart>
            <Link className={styles.lineBtn} href="/mock#cse-pro-h">
              Full-length mock
            </Link>
          </div>
        </div>
        <div className={styles.coverSeal}>
          <Seal top="CAREER SERVICE" bottom="SECOND LEVEL" center="II" size={132} />
        </div>
      </header>

      <div className={styles.spread}>
        <section className={styles.leaf} aria-labelledby="part-h">
          <p className={styles.leafHead}>Particulars of the examination</p>
          <h2 id="part-h" className="visually-hidden">
            Examination format
          </h2>
          <dl className={styles.fields}>
            <div>
              <dt>Scored items (test proper)</dt>
              <dd className="num">{level.testProper}</dd>
            </div>
            <div>
              <dt>EDQ — not scored</dt>
              <dd className="num">{level.edq}</dd>
            </div>
            <div>
              <dt>Total on the booklet</dt>
              <dd className="num">{level.total}</dd>
            </div>
            <div>
              <dt>Time limit</dt>
              <dd>{level.timeLimit}</dd>
            </div>
            <div className={styles.wide}>
              <dt>Passing requirement</dt>
              <dd>{cseFormat.passing}</dd>
            </div>
            <div className={styles.wide}>
              <dt>Eligibility conferred</dt>
              <dd>{level.eligibility}</dd>
            </div>
          </dl>
          <p className="note">
            <strong>About the 20 EDQ items.</strong> They are the Examinee Descriptive Questionnaire, personal-data
            items that are not scored. {cseFormat.conversionNote}
          </p>
          <Cite ids={cseFormat.sourceIds} />
          <p className={styles.folio} aria-hidden="true">
            — i —
          </p>
        </section>

        <section className={styles.leaf} aria-labelledby="index-h">
          <p className={styles.leafHead}>Coverage index</p>
          <h2 id="index-h" className="visually-hidden">
            Coverage
          </h2>
          <ol className={styles.index}>
            {track.subjects.map((id, n) => {
              const s = getSubject(id);
              const count = questionsForTrack(track.id, [id]).length;
              return (
                <li key={id}>
                  <span className={styles.part}>Part {formNo(n + 1)}</span>
                  <div className={styles.entry}>
                    <Link href={`/learn/${id}`} className={styles.entryTitle}>
                      {s.title}
                    </Link>
                    <span className={styles.leader} aria-hidden="true" />
                    <span className={`num ${styles.entryCount}`}>{count} items</span>
                  </div>
                  <p className={styles.entryScope}>
                    {s.givenIn !== "—" ? `${s.givenIn}. ` : ""}
                    {s.scope}
                  </p>
                  <div className={styles.entryActions}>
                    <BasisTag basis={s.coverageBasis} />
                    {s.tracks.length === 1 ? <span className="tag tag--teal">Professional only</span> : null}
                    <Link href={`/learn/${id}`}>Notes</Link>
                    <Link href={`/practice?track=${track.id}&subject=${id}`}>Practise</Link>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="small muted num">
            {bankTotal} practice items for this level. CSC does not publish how many items each part has.
          </p>
          <p className={styles.folio} aria-hidden="true">
            — ii —
          </p>
        </section>
      </div>

      <section className={styles.instr} aria-labelledby="mock-h">
        <h2 id="mock-h">Before the real sitting</h2>
        <div className={styles.instrGrid}>
          <p>
            A full-length mock gives you {level.testProper} different items in {level.timeLimit}, the official scored
            count and time limit. The {level.edq} EDQ items are not simulated. For shorter timed work, the official
            pace is about {officialPaceSec(track.id)} seconds per item.
          </p>
          <div className="stack-sm">
            <p className="small">
              Your record: <TrackRecordCell track={track.id} />
            </p>
            <div className="row">
              <Link className="btn" href="/mock#cse-pro-h">
                Start a full-length mock
              </Link>
              <Link className="btn btn--quiet" href={`/practice?track=${track.id}&timer=official`}>
                Timed set at official pace
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
