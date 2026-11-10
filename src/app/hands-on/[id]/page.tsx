
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import HandsOnIDE from "@/components/ide/HandsOnIDE";
import HandsOnChecklist from "@/components/HandsOnChecklist";
import SolutionReveal from "@/components/handson/SolutionReveal";
import styles from "@/components/handson/handson.module.css";
import { DIFFICULTY_LABEL, handsOnAreaById, handsOnAreas, handsOnById, handsOnTasks, LANGUAGE_NOTE, specNo } from "@/content/handson";
import { handsOnSolutions } from "@/content/handson-solutions.generated";
import type { HandsOnAreaId } from "@/content/types";
import { formatMinutes } from "@/lib/format";

export function generateStaticParams() {
  return handsOnTasks.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/hands-on/[id]">): Promise<Metadata> {
  const { id } = await params;
  const t = handsOnById(id);
  return t ? { title: `${t.title} · hands-on spec`, description: t.scenario } : {};
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={styles.block}>
      <span className={styles.blockLabel}><T text={title}/></span>
      {children}
    </div>
  );
}

async function HandsOnDetailContent({ params }: { params: PageProps<"/hands-on/[id]">["params"] }) {
  const { id } = await params;
  const task = handsOnById(id);
  if (!task) notFound();
  const sol = handsOnSolutions[task.id];
  const idx = handsOnTasks.findIndex((t) => t.id === task.id);
  const prev = handsOnTasks[idx - 1];
  const next = handsOnTasks[idx + 1];
  const primary = task.area ? handsOnAreaById(task.area) : null;
  const coveredAreas = handsOnAreas.filter((a) => task.covers[a.id]?.length);
  const areaTitle = (aid: string) => handsOnAreaById(aid as HandsOnAreaId)?.title ?? aid;
  const totalPoints = task.rubric.reduce((n, r) => n + r.points, 0);
  const usesSqlite = sol.java.includes("jdbc:sqlite");
  let sec = 0;
  const n = () => String(++sec).padStart(2, "0");

  return (
    <article className={`page ${styles.page}`} data-track="dict">
      <header className={styles.specHead}>
        <div className={styles.headBar}>
          <span><T text=" $ cat "/><Link href="/hands-on"><T text="hands-on"/></Link><T text="/"/>{task.id}<T text=".spec "/></span>
          <span>{specNo(task.id)}</span>
        </div>
        <div className={styles.specTop}>
          <div className={styles.specIntro}>
            <p className={styles.kicker}><T text={primary ? `Area ${String(primary.no).padStart(2, "0")} · ${primary.title}` : "Capstone · all seven areas"}/></p>
            <h1 className={styles.title}>{task.title}</h1>
            <p className={styles.lede}>{task.scenario}</p>
          </div>
          <dl className={styles.titleBlock} aria-label="Spec details">
            <div>
              <dt><T text="Spec no."/></dt>
              <dd>{specNo(task.id)}</dd>
            </div>
            <div>
              <dt><T text="Level"/></dt>
              <dd>{DIFFICULTY_LABEL[task.difficulty]}</dd>
            </div>
            <div>
              <dt><T text="Time box"/></dt>
              <dd>{formatMinutes(task.minutes * 60)}</dd>
            </div>
            <div>
              <dt><T text="Reference"/></dt>
              <dd><T text="Java · C#"/></dd>
            </div>
            <div className={styles.titleBlockWide}>
              <dt><T text="Grading"/></dt>
              <dd><T text="Self-assessed · rubric is ours, not DICT's"/></dd>
            </div>
          </dl>
        </div>
      </header>

      <section className={styles.specSection} aria-labelledby="cov-h">
        <h2 id="cov-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Coverage "/></h2>
        <table className={styles.specTable}>
          <thead>
            <tr>
              <th scope="col"><T text="Area"/></th>
              <th scope="col"><T text="Sub-skills practised"/></th>
              <th scope="col"><T text="Role"/></th>
            </tr>
          </thead>
          <tbody>
            {coveredAreas.map((a) => (
              <tr key={a.id}>
                <th scope="row">
                  {String(a.no).padStart(2, "0")} {a.title}
                </th>
                <td>{task.covers[a.id]!.join(", ")}</td>
                <td><T text={task.area === a.id ? "Primary" : "Also"}/></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <HandsOnIDE taskId={task.id} sampleInput={sol.sampleInput} sampleOutput={sol.sampleOutput} fixtures={sol.fixtures} database={!!task.database} />

      <section className={styles.specSection} aria-labelledby="req-h">
        <h2 id="req-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Requirements "/></h2>
        <ol className={styles.reqs}>
          {task.requirements.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </section>

      <section className={styles.specSection} aria-labelledby="io-h">
        <h2 id="io-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Input and output "/></h2>
        <div className={styles.twoCol}>
          <Block title="Input">
            <ul className={styles.dashList}>
              {task.inputSpec.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Block>
          <Block title="Output">
            <ul className={styles.dashList}>
              {task.outputSpec.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Block>
        </div>
        <div className={styles.twoCol}>
          <Block title="Sample input · stdin">
            <pre className={styles.term} tabIndex={0}>
              <code>{sol.sampleInput}</code>
            </pre>
          </Block>
          <Block title="Expected output · stdout">
            <pre className={styles.term} tabIndex={0}>
              <code>{sol.sampleOutput}</code>
            </pre>
          </Block>
        </div>
        {sol.fixtures.map((f) => (
          <Block key={f.name} title={`Given file · ${f.name}`}>
            <pre className={styles.term} tabIndex={0}>
              <code>{f.content}</code>
            </pre>
          </Block>
        ))}
        {sol.expectedFiles.map((f) => (
          <Block key={f.name} title={`File after the sample run · ${f.name}`}>
            <pre className={styles.term} tabIndex={0}>
              <code>{f.content}</code>
            </pre>
          </Block>
        ))}
        <p className="small muted"><T text="Match the sample exactly first, then write at least two test inputs of your own."/></p>
      </section>

      <section className={styles.specSection} aria-labelledby="edge-h">
        <h2 id="edge-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Edge cases to test "/></h2>
        <ul className={styles.edgeList}>
          {task.edgeCases.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>

      {task.database ? (
        <section className={styles.specSection} aria-labelledby="db-h">
          <h2 id="db-h" className={styles.secHead}>
            <span className={styles.secNo}>{n()}</span><T text=" Database "/></h2>
          <p>
            <strong><T text="Engine:"/></strong> {task.database.engine}<T text=". An embedded database needs no server, which suits a timed sitting. "/></p>
          <ul className={styles.dashList}>
            {task.database.notes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {sol.schema ? (
            <Block title="schema.sql">
              <pre className={styles.term} tabIndex={0}>
                <code>{sol.schema}</code>
              </pre>
            </Block>
          ) : (
            <p className="small muted"><T text="The table definitions are in the requirements above and in the reference solution."/></p>
          )}
        </section>
      ) : null}

      <section className={styles.specSection} aria-labelledby="start-h">
        <h2 id="start-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Starter outline and hints "/></h2>
        <div className={styles.twoCol}>
          <Block title={task.difficulty === "capstone" ? "Suggested six-hour plan" : "Outline"}>
            <ol className={styles.outline}>
              {task.outline.map((x) => (
                <li key={x}>
                  <code>{x}</code>
                </li>
              ))}
            </ol>
          </Block>
          <Block title="Hints">
            {task.hints.map((h, i) => (
              <details key={h} className={styles.hint}>
                <summary><T text="Hint "/>{i + 1}</summary>
                <p>{h}</p>
              </details>
            ))}
          </Block>
        </div>
      </section>

      <section className={styles.specSection} aria-labelledby="rub-h">
        <h2 id="rub-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Practice rubric "/></h2>
        <div className={styles.scroller} role="region" aria-label="Rubric" tabIndex={0}>
          <table className={styles.specTable}>
            <thead>
              <tr>
                <th scope="col"><T text="Criterion"/></th>
                <th scope="col"><T text="Sub-skills"/></th>
                <th scope="col"><T text="Look for"/></th>
                <th scope="col" className="num"><T text=" Pts "/></th>
              </tr>
            </thead>
            <tbody>
              {task.rubric.map((r) => (
                <tr key={r.criterion}>
                  <th scope="row">{r.criterion}</th>
                  <td className={styles.skillCell}>
                    {r.skills.map((s) => {
                      const [a, k] = s.split(":");
                      return (
                        <span key={s} className={styles.skillTag} title={areaTitle(a)}>
                          {k}
                        </span>
                      );
                    })}
                  </td>
                  <td>{r.lookFor}</td>
                  <td className="num">{r.points}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={3}><T text=" Total "/></th>
                <td className="num">{totalPoints}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="small muted"><T text="Our own weighting for practice. It is not the DICT scoring scheme."/></p>
      </section>

      <section className={styles.specSection} aria-labelledby="chk-h">
        <h2 id="chk-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Self-check "/></h2>
        <p className="small muted"><T text="Tick only what you have verified by running your own program."/></p>
        <HandsOnChecklist taskId={task.id} items={task.selfChecks} />
      </section>

      <section className={styles.specSection} aria-labelledby="sol-h">
        <h2 id="sol-h" className={styles.secHead}>
          <span className={styles.secNo}>{n()}</span><T text=" Reference solution "/></h2>
        <p className="small muted">
          <T text={task.difficulty === "capstone" ? "A compilable sketch of one structure for the capstone. " : ""}/><T text=" Both versions compiled and reproduced the sample output on Java 21 and .NET 8 when this site was built. "/>{LANGUAGE_NOTE}
        </p>
        <SolutionReveal key={task.id} java={sol.java} csharp={sol.csharp} usesSqlite={usesSqlite} />
      </section>

      {task.notes?.length ? (
        <section className={styles.specSection} aria-labelledby="notes-h">
          <h2 id="notes-h" className={styles.secHead}>
            <span className={styles.secNo}>{n()}</span><T text=" Exam-day habits "/></h2>
          <ul className={styles.dashList}>
            {task.notes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <nav className={styles.pager} aria-label="Other exercises">
        {prev ? (
          <Link href={`/hands-on/${prev.id}`}>
            <span className="control"><T text="← "/>{specNo(prev.id)}</span> {prev.title}
          </Link>
        ) : (
          <span />
        )}
        <Link href="/hands-on"><T text="Coverage matrix"/></Link>
        {next ? (
          <Link href={`/hands-on/${next.id}`}>
            {next.title} <span className="control">{specNo(next.id)}<T text=" →"/></span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}

// Params are read inside Suspense so navigation can show the static shell instantly.
export default function HandsOnDetail({ params }: PageProps<"/hands-on/[id]">) {
  return (
    <Suspense fallback={<div className="page" aria-busy="true" />}>
      <HandsOnDetailContent params={params} />
    </Suspense>
  );
}
