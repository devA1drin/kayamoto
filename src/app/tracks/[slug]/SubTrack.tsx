import Link from "next/link";
import BasisTag from "@/components/BasisTag";
import Cite from "@/components/Cite";
import QuickStart from "@/components/QuickStart";
import { TrackRecordCell } from "@/components/desk/DeskLocal";
import FilingTabs from "@/components/ui/FilingTabs";
import { cseFormat } from "@/content/sources";
import { getSubject, getTrack } from "@/content/taxonomy";
import { countBySkill, questionsForTrack } from "@/lib/bank";
import { officialPaceSec } from "@/lib/quiz";
import styles from "./sub.module.css";

/** CSE Subprofessional — a filing drawer: a label plate up front, index-tabbed cards inside. */
export default function SubTrack() {
  const track = getTrack("cse-sub");
  const level = cseFormat.levels.find((l) => l.track === track.id)!;
  const bankTotal = questionsForTrack(track.id).length;
  const clerical = getSubject("clerical");
  const clericalSkills = countBySkill("clerical");

  const format = (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>Examination format</h2>
      <table className={styles.ruledTable}>
        <tbody>
          <tr>
            <th scope="row">Scored items (test proper)</th>
            <td className="num">{level.testProper}</td>
          </tr>
          <tr>
            <th scope="row">EDQ (questionnaire, not scored)</th>
            <td className="num">{level.edq}</td>
          </tr>
          <tr>
            <th scope="row">Total items on the booklet</th>
            <td className="num">{level.total}</td>
          </tr>
          <tr>
            <th scope="row">Time limit</th>
            <td>{level.timeLimit}</td>
          </tr>
          <tr>
            <th scope="row">Passing requirement</th>
            <td>{cseFormat.passing}</td>
          </tr>
          <tr>
            <th scope="row">Eligibility conferred</th>
            <td>{level.eligibility}</td>
          </tr>
        </tbody>
      </table>
      <p className="note">
        <strong>165, not 170.</strong> The Subprofessional booklet has 165 items; 20 of them are the unscored
        Examinee Descriptive Questionnaire. {cseFormat.conversionNote}
      </p>
      <Cite ids={cseFormat.sourceIds} />
    </div>
  );

  const subjects = (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>Subjects in this drawer</h2>
      <ol className={styles.cards}>
        {track.subjects.map((id, n) => {
          const s = getSubject(id);
          const count = questionsForTrack(track.id, [id]).length;
          return (
            <li key={id} className={styles.miniCard}>
              <span className={styles.miniNo}>{String.fromCharCode(65 + n)}</span>
              <div className={styles.miniBody}>
                <h3>
                  <Link href={`/learn/${id}`}>{s.title}</Link>
                </h3>
                <p className="small muted">
                  {s.givenIn !== "—" ? `${s.givenIn}. ` : ""}
                  {s.scope}
                </p>
                <div className={styles.miniFoot}>
                  <BasisTag basis={s.coverageBasis} />
                  <span className="small num">{count} items</span>
                  <Link className="small" href={`/practice?track=${track.id}&subject=${id}`}>
                    Practise
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="small muted num">
        {bankTotal} practice items for this level. CSC does not publish an item count per subject.
      </p>
    </div>
  );

  const clericalPanel = (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>Clerical Ability — only in Subprofessional</h2>
      <p className={styles.ruledText}>{clerical.scope}</p>
      <ul className={styles.skillList}>
        {clerical.skills.map((sk) => (
          <li key={sk.id}>
            <span>{sk.label}</span>
            <span className="num">{clericalSkills[sk.id] ?? 0} items</span>
          </li>
        ))}
      </ul>
      <div className="row">
        <QuickStart
          track={track.id}
          subjects={["clerical"]}
          count={10}
          label="Clerical · Subprofessional"
          className="btn"
        >
          10 clerical items
        </QuickStart>
        <Link className="btn btn--quiet" href="/learn/clerical">
          Filing and spelling notes
        </Link>
      </div>
    </div>
  );

  const mock = (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>Full-length mock</h2>
      <p className={styles.ruledText}>
        {level.testProper} different items in {level.timeLimit}: the official scored count and time limit. The{" "}
        {level.edq} EDQ items are not simulated. For shorter timed sets, the official pace is about{" "}
        {officialPaceSec(track.id)} seconds per item.
      </p>
      <p className={styles.ruledText}>
        Your record: <TrackRecordCell track={track.id} />
      </p>
      <div className="row">
        <Link className="btn" href="/mock#cse-sub-h">
          Start a full-length mock
        </Link>
        <Link className="btn btn--quiet" href={`/practice?track=${track.id}&timer=official`}>
          Timed set at official pace
        </Link>
      </div>
    </div>
  );

  return (
    <div className={styles.wrap} data-track="cse-sub">
      <header className={styles.drawer}>
        <div className={styles.plate}>
          <span className={styles.rivet} aria-hidden="true" />
          <div className={styles.plateCard}>
            <p className="control">Drawer S · first level</p>
            <h1 className={styles.title}>CSE Subprofessional</h1>
            <p className={styles.plateSub}>{track.body}</p>
          </div>
          <span className={styles.rivet} aria-hidden="true" />
        </div>
        <div className={styles.drawerSide}>
          <p className="lede">{track.summary}</p>
          <div className="row">
            <Link className="btn" href={`/practice?track=${track.id}`}>
              Build a practice set
            </Link>
            <QuickStart track={track.id} count={10} className="btn btn--quiet">
              Quick 10-item set
            </QuickStart>
          </div>
        </div>
        <span className={styles.handle} aria-hidden="true" />
      </header>

      <FilingTabs
        label="Subprofessional sections"
        panels={[
          { id: "format", tab: "A", label: "Format", content: format },
          { id: "subjects", tab: "B", label: "Subjects", content: subjects },
          { id: "clerical", tab: "C", label: "Clerical", content: clericalPanel },
          { id: "mock", tab: "D", label: "Mock exam", content: mock },
        ]}
      />
    </div>
  );
}
