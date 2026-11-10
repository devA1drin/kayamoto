
import { T } from "@/components/features/LanguageProvider";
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
      <h2 className={styles.cardTitle}><T text="Examination format"/></h2>
      <table className={styles.ruledTable}>
        <tbody>
          <tr>
            <th scope="row"><T text="Scored items (test proper)"/></th>
            <td className="num">{level.testProper}</td>
          </tr>
          <tr>
            <th scope="row"><T text="EDQ (questionnaire, not scored)"/></th>
            <td className="num">{level.edq}</td>
          </tr>
          <tr>
            <th scope="row"><T text="Total items on the booklet"/></th>
            <td className="num">{level.total}</td>
          </tr>
          <tr>
            <th scope="row"><T text="Time limit"/></th>
            <td><T text={level.timeLimit}/></td>
          </tr>
          <tr>
            <th scope="row"><T text="Passing requirement"/></th>
            <td>{cseFormat.passing}</td>
          </tr>
          <tr>
            <th scope="row"><T text="Eligibility conferred"/></th>
            <td>{level.eligibility}</td>
          </tr>
        </tbody>
      </table>
      <p className="note">
        <strong><T text="165, not 170."/></strong><T text=" The Subprofessional booklet has 165 items; 20 of them are the unscored Examinee Descriptive Questionnaire. "/>{cseFormat.conversionNote}
      </p>
      <Cite ids={cseFormat.sourceIds} />
    </div>
  );

  const subjects = (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}><T text="Subjects in this drawer"/></h2>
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
                  <T text={s.givenIn !== "—" ? `${s.givenIn}. ` : ""}/>
                  {s.scope}
                </p>
                <div className={styles.miniFoot}>
                  <BasisTag basis={s.coverageBasis} />
                  <span className="small num">{count}<T text=" items"/></span>
                  <Link className="small" href={`/practice?track=${track.id}&subject=${id}`}><T text=" Practise "/></Link>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="small muted num">
        {bankTotal}<T text=" practice items for this level. CSC does not publish an item count per subject. "/></p>
    </div>
  );

  const clericalPanel = (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}><T text="Clerical Ability — only in Subprofessional"/></h2>
      <p className={styles.ruledText}>{clerical.scope}</p>
      <ul className={styles.skillList}>
        {clerical.skills.map((sk) => (
          <li key={sk.id}>
            <span>{sk.label}</span>
            <span className="num">{clericalSkills[sk.id] ?? 0}<T text=" items"/></span>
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
        ><T text=" 10 clerical items "/></QuickStart>
        <Link className="btn btn--quiet" href="/learn/clerical"><T text=" Filing and spelling notes "/></Link>
      </div>
    </div>
  );

  const mock = (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}><T text="Full-length mock"/></h2>
      <p className={styles.ruledText}>
        {level.testProper}<T text=" different items in "/><T text={level.timeLimit}/><T text=": the official scored count and time limit. The"/><T text={" "}/>
        {level.edq}<T text=" EDQ items are not simulated. For shorter timed sets, the official pace is about"/><T text={" "}/>
        {officialPaceSec(track.id)}<T text=" seconds per item. "/></p>
      <p className={styles.ruledText}><T text=" Your record: "/><TrackRecordCell track={track.id} />
      </p>
      <div className="row">
        <Link className="btn" href="/mock#cse-sub-h"><T text=" Start a full-length mock "/></Link>
        <Link className="btn btn--quiet" href={`/practice?track=${track.id}&timer=official`}><T text=" Timed set at official pace "/></Link>
      </div>
    </div>
  );

  return (
    <div className={styles.wrap} data-track="cse-sub">
      <header className={styles.drawer}>
        <div className={styles.plate}>
          <span className={styles.rivet} aria-hidden="true" />
          <div className={styles.plateCard}>
            <p className="control"><T text="Drawer S · first level"/></p>
            <h1 className={styles.title}><T text="CSE Subprofessional"/></h1>
            <p className={styles.plateSub}>{track.body}</p>
          </div>
          <span className={styles.rivet} aria-hidden="true" />
        </div>
        <div className={styles.drawerSide}>
          <p className="lede">{track.summary}</p>
          <div className="row">
            <Link className="btn" href={`/practice?track=${track.id}`}><T text=" Build a practice set "/></Link>
            <QuickStart track={track.id} count={10} className="btn btn--quiet"><T text=" Quick 10-item set "/></QuickStart>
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
