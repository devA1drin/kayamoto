import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import HandsOnChecklist from "@/components/HandsOnChecklist";
import { handsOnById, handsOnTasks } from "@/content/handson";
import { formatMinutes } from "@/lib/format";
import styles from "../handson.module.css";

export function generateStaticParams() {
  return handsOnTasks.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/hands-on/[id]">): Promise<Metadata> {
  const { id } = await params;
  const t = handsOnById(id);
  return t ? { title: t.title, description: t.brief } : {};
}

async function HandsOnDetailContent({ params }: { params: PageProps<"/hands-on/[id]">["params"] }) {
  const { id } = await params;
  const task = handsOnById(id);
  if (!task) notFound();
  const totalPoints = task.rubric.reduce((n, r) => n + r.points, 0);
  const idx = handsOnTasks.findIndex((t) => t.id === task.id);
  const next = handsOnTasks[idx + 1];

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">
          <Link href="/hands-on">Hands-on exercises</Link> · {formatMinutes(task.suggestedMinutes * 60)} suggested
        </p>
        <h1>{task.title}</h1>
        <p className="lede">{task.brief}</p>
        <div className="row">
          {task.focus.map((f) => (
            <span key={f} className="tag tag--teal">
              {f}
            </span>
          ))}
          <span className="tag">Self-assessed</span>
        </div>
      </header>

      <div className={styles.detail}>
        <section aria-labelledby="req-h" className="stack">
          <h2 id="req-h">Requirements</h2>
          <ol className={styles.reqs}>
            {task.requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="io-h" className="stack">
          <h2 id="io-h">Sample run</h2>
          <div className={styles.io}>
            <div className="stack-sm">
              <span className="eyebrow">Input</span>
              <pre className="code-block">
                <code>{task.sampleInput}</code>
              </pre>
            </div>
            <div className="stack-sm">
              <span className="eyebrow">Expected output</span>
              <pre className="code-block">
                <code>{task.sampleOutput}</code>
              </pre>
            </div>
          </div>
          <p className="small muted">
            Exact wording and spacing can differ; the values and order should match. Write at least two test
            cases of your own.
          </p>
        </section>

        <section aria-labelledby="rub-h" className="stack">
          <h2 id="rub-h">Practice rubric</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Criterion</th>
                  <th scope="col">Look for</th>
                  <th scope="col" className="num">
                    Points
                  </th>
                </tr>
              </thead>
              <tbody>
                {task.rubric.map((r) => (
                  <tr key={r.criterion}>
                    <td style={{ fontWeight: 600 }}>{r.criterion}</td>
                    <td>{r.lookFor}</td>
                    <td className="num">{r.points}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={2} style={{ fontWeight: 600 }}>
                    Total
                  </td>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {totalPoints}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="small muted">Our own weighting for practice. It is not the DICT scoring scheme.</p>
        </section>

        <section aria-labelledby="chk-h" className="stack">
          <h2 id="chk-h">Self-checks</h2>
          <p className="small muted">Tick only what you have actually verified by running your program.</p>
          <HandsOnChecklist taskId={task.id} items={task.selfChecks} />
        </section>

        <section aria-labelledby="notes-h" className="stack">
          <h2 id="notes-h">Notes</h2>
          <ul className="stack-sm">
            {task.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>

        {next ? (
          <p>
            Next exercise: <Link href={`/hands-on/${next.id}`}>{next.title}</Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}

// Params are read inside Suspense so navigation can show the static shell instantly.
// Known params are prerendered at build time, so the fallback is rarely seen.
export default function HandsOnDetail({ params }: PageProps<"/hands-on/[id]">) {
  return (
    <Suspense fallback={<div className="page" aria-busy="true" />}>
      <HandsOnDetailContent params={params} />
    </Suspense>
  );
}
