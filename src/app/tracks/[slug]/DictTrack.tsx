
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import BasisTag from "@/components/BasisTag";
import Cite from "@/components/Cite";
import QuickStart from "@/components/QuickStart";
import { TrackRecordCell } from "@/components/desk/DeskLocal";
import { handsOnAreas, handsOnTasks } from "@/content/handson";
import { dictFacts } from "@/content/sources";
import { getSubject, getTrack } from "@/content/taxonomy";
import type { SubjectId } from "@/content/types";
import { questionsForTrack } from "@/lib/bank";
import styles from "./dict.module.css";

/** One short, correct illustration per diagnostic topic, shown in the topic grid. */
const SNIPPETS: Partial<Record<SubjectId, string>> = {
  "program-simulation": "x = 3\nfor i in 1..3:\n  x = x * i\nprint x   # 18",
  "number-systems": "1011₂ = 11₁₀\n0x2F  = 47₁₀\n17₈   = 15₁₀",
  "data-structures": "push 1, push 2, pop\n→ stack: [1]\nenqueue 1, 2; dequeue\n→ queue: [2]",
  sdlc: "plan → analyze → design\n→ build → test → deploy\n→ maintain",
  oop: "class Dog extends Animal\n  speak() → \"Woof\"\n# override = polymorphism",
  networking: "192.168.1.10/24\nnetwork 192.168.1.0\nhosts   254",
  "file-access": "sequential: read 1..n\nrandom: seek(k * size)\nindexed: key → offset",
  databases: "SELECT name FROM emp\nWHERE dept = 'IT'\nORDER BY name;",
  "ict-trends": "cloud · IoT · AI\nRA 10173 (data privacy)\nRA 10175 (cybercrime)",
};

/** DICT — blueprint sheet: a two-stage pipeline, then a topic grid with code snippets. */
export default function DictTrack() {
  const track = getTrack("dict");
  const bankTotal = questionsForTrack(track.id).length;
  const [written, practical] = dictFacts.stages;

  return (
    <div className={styles.wrap} data-track="dict">
      <header className={styles.head}>
        <div className={styles.headBar} aria-hidden="true">
          <span><T text="~/dict/ict-proficiency"/></span>
          <span><T text="sheet 1 of 1 · rev 2023 guidance"/></span>
        </div>
        <div className={styles.headBody}>
          <p className={styles.prompt}>
            <span aria-hidden="true"><T text="$ "/></span><T text="open track --exam=dict "/></p>
          <h1 className={styles.title}><T text="DICT ICT Proficiency"/></h1>
          <p className={styles.lede}>{track.summary}</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={`/practice?track=${track.id}`}><T text=" build practice set "/></Link>
            <QuickStart track={track.id} count={10} className={styles.ghost}><T text=" quick 10 written "/></QuickStart>
            <Link className={styles.ghost} href="/hands-on"><T text=" hands-on briefs "/></Link>
          </div>
          <p className={styles.record}><T text=" record: "/><TrackRecordCell track={track.id} />
          </p>
        </div>
      </header>

      <section aria-labelledby="pipe-h" className={styles.blueprint}>
        <h2 id="pipe-h" className={styles.bpTitle}><T text=" Fig. 1 — Examination stages "/></h2>
        <ol className={styles.pipeline}>
          <li className={styles.node}>
            <span className={styles.nodeNo}><T text="STAGE 1 · "/>{written.kind}</span>
            <h3>{written.name}</h3>
            <p>{written.detail}</p>
            <p className={styles.nodeMeta}><T text="Items · time · scoring: not verified"/></p>
          </li>
          <li className={styles.arrow} aria-hidden="true">
            <span><T text="then"/></span>
          </li>
          <li className={styles.node}>
            <span className={styles.nodeNo}><T text="STAGE 2 · "/>{practical.kind}</span>
            <h3>{practical.name}</h3>
            <p>{practical.detail}</p>
            <p className={styles.nodeMeta}><T text=" Practice: "/>{handsOnTasks.length}<T text=" self-assessed briefs over "/>{handsOnAreas.length}<T text=" areas "/></p>
          </li>
        </ol>
        <p className="note">
          <strong><T text="2023 historical guidance."/></strong> {dictFacts.caveat}
        </p>
        <Cite ids={dictFacts.sourceIds} />
      </section>

      <section aria-labelledby="topics-h">
        <div className={styles.gridHead}>
          <h2 id="topics-h"><T text="Fig. 2 — Written diagnostic topics"/></h2>
          <span className="control">{bankTotal}<T text=" practice items"/></span>
        </div>
        <ul className={styles.topics}>
          {track.subjects.map((id) => {
            const s = getSubject(id);
            const n = questionsForTrack(track.id, [id]).length;
            return (
              <li key={id} className={`${styles.topic} ${s.coverageBasis === "supplementary" ? styles.supp : ""}`}>
                <div className={styles.topicHead}>
                  <h3>
                    <Link href={`/learn/${id}`}>{s.title}</Link>
                  </h3>
                  <span className="num mono small">{n}</span>
                </div>
                {SNIPPETS[id] ? (
                  <pre className={styles.snippet} aria-hidden="true">
                    {SNIPPETS[id]}
                  </pre>
                ) : null}
                <p className="small muted">{s.scope}</p>
                <div className={styles.topicFoot}>
                  <BasisTag basis={s.coverageBasis} />
                  <Link className="small" href={`/practice?track=${track.id}&subject=${id}`}><T text=" practise "/></Link>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="small muted" style={{ marginTop: "var(--space-3)" }}><T text=" The 2023 FAQ copy lists eight diagnostic areas: program simulation, number systems, data structures, SDLC, OOP concepts, networking concepts, file access methods and database concepts. ICT trends is extra study from the outline supplied to us; it is not in that list. "/></p>
        <p className="small muted" style={{ marginTop: "var(--space-2)" }}>
          {dictFacts.eligibility}
        </p>
      </section>
    </div>
  );
}
