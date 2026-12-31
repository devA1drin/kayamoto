use crate::components::parallax_hero::ParallaxHero;
use crate::components::protected::Protected;
use crate::state::use_ctx;
use kayamoto_shared::analytics::{cse_readiness, pace_history, subject_trends, TrendPoint};
use kayamoto_shared::content::{get_subject, get_track};
use leptos::prelude::*;
use leptos_router::components::A;

#[component]
fn Sparkline(points: Vec<TrendPoint>) -> impl IntoView {
    let w = 160.0f64;
    let h = 40.0f64;
    let n = points.len();
    let coords: Vec<(f64, f64)> = points.iter().enumerate().map(|(i, p)| {
        let x = if n <= 1 { w / 2.0 } else { (i as f64 / (n - 1) as f64) * (w - 8.0) + 4.0 };
        let y = h - 4.0 - (p.pct as f64 / 100.0) * (h - 8.0);
        (x, y)
    }).collect();
    let path: String = coords.iter().enumerate()
        .map(|(i, (x, y))| format!("{}{x:.1},{y:.1}", if i == 0 { "M" } else { "L" }))
        .collect::<Vec<_>>().join(" ");
    let y80 = h - 4.0 - 0.8 * (h - 8.0);
    view! {
        <svg class="spark" viewBox="0 0 160 40" width="160" height="40" role="img" aria-label="Accuracy trend">
            <line x1="0" x2="160" y1=format!("{y80:.1}") y2=format!("{y80:.1}") class="spark-ref" />
            <path d=path class="spark-line" />
            {coords.into_iter().map(|(x, y)| view! {
                <circle cx=format!("{x:.1}") cy=format!("{y:.1}") r="2.6" class="spark-dot" />
            }).collect_view()}
        </svg>
    }
}

#[component]
pub fn AnalyticsPage() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <Protected>
            <div class="page">
                <ParallaxHero
                    form_code="FORM CC-16"
                    kicker="ANALYTICS"
                    title=ctx.tr("Score and timing analytics")
                    lead=ctx.tr("Trends from your own submitted sets and mocks. Practice-based only: these numbers are not predictions of an official rating.")
                    watermark="%"
                />
                {move || {
                    let st = ctx.store.get();
                    let trends = subject_trends(&st.sessions, 10);
                    let pace = pace_history(&st.sessions, 12);
                    let ready = [cse_readiness(&st.sessions, "cse-pro"), cse_readiness(&st.sessions, "cse-sub")];
                    if trends.is_empty() {
                        return view! {
                            <section class="feature-card px-steady">
                                <h2>{ctx.tr("No submitted sets yet")}</h2>
                                <p>{ctx.tr("Finish a practice set or mock and your accuracy and pace trends will appear here.")}</p>
                                <A href="/practice" attr:class="btn btn--primary">{ctx.tr("Start a practice set")}</A>
                            </section>
                        }.into_any();
                    }
                    view! {
                        <div class="stack">
                            <section class="feature-card px-steady">
                                <h2>{ctx.tr("Practice readiness (CSE)")}</h2>
                                <div class="feature-grid">
                                    {ready.into_iter().map(|r| {
                                        let (label, cls) = match r.band {
                                            "above" => ("85% of items or more correct", "tag tag--good"),
                                            "borderline" => ("Around the 75–85% range", "tag"),
                                            "below" => ("Below 75% of items correct", "tag tag--bad"),
                                            _ => ("Not enough practice yet (answer at least 50 items at this level)", "tag"),
                                        };
                                        view! {
                                            <div class="analytics-tile" data-track=r.track.clone()>
                                                <p class="control">{get_track(&r.track).map(|t| t.name.clone()).unwrap_or_else(|| r.track.clone())}</p>
                                                <p class="analytics-big">{r.pct.map(|p| format!("{p}%")).unwrap_or_else(|| "—".into())}</p>
                                                <p><span class=cls>{ctx.tr(label)}</span></p>
                                                <p class="small muted">{format!("{} recent items · {} full mocks", r.basis, r.mocks)}</p>
                                            </div>
                                        }
                                    }).collect_view()}
                                </div>
                                <p class="note">{ctx.tr("How to read this: CSC requires a general rating of at least 80.00 but does not publish how raw scores convert to that rating, so 80% of items correct is not the same as passing. Treat this only as a practice yardstick. DICT: no verified passing rule is shown here, only your accuracy.")}</p>
                            </section>

                            <section class="feature-card px-steady">
                                <h2>{ctx.tr("Accuracy by subject")}</h2>
                                <div class="table-wrap">
                                    <table class="data-table analytics-table">
                                        <thead><tr><th>"Subject"</th><th>"Trend"</th><th class="num">"Last 3 sets"</th><th class="num">"All time"</th><th class="num">"Items"</th></tr></thead>
                                        <tbody>
                                            {trends.into_iter().map(|t| view! {
                                                <tr>
                                                    <td>{get_subject(&t.subject).map(|s| s.title.clone()).unwrap_or(t.subject)}</td>
                                                    <td><Sparkline points=t.points /></td>
                                                    <td class="num">{format!("{}%", t.recent_pct)}</td>
                                                    <td class="num">{format!("{}%", t.overall_pct)}</td>
                                                    <td class="num">{t.total}</td>
                                                </tr>
                                            }).collect_view()}
                                        </tbody>
                                    </table>
                                </div>
                            </section>

                            <section class="feature-card px-steady">
                                <h2>{ctx.tr("Pace (seconds per item)")}</h2>
                                <div class="table-wrap">
                                    <table class="data-table">
                                        <thead><tr><th>"Set"</th><th class="num">"Your pace"</th><th class="num">"Official pace"</th></tr></thead>
                                        <tbody>
                                            {pace.into_iter().rev().map(|p| {
                                                let slow = p.official_sec.map(|o| p.sec_per_item > o).unwrap_or(false);
                                                view! {
                                                    <tr>
                                                        <td>{p.label}{if p.timed { "" } else { " (untimed)" }}</td>
                                                        <td class="num"><span class=if slow { "tag tag--bad" } else { "" }>{format!("{}s", p.sec_per_item)}</span></td>
                                                        <td class="num">{p.official_sec.map(|o| format!("{o}s")).unwrap_or_else(|| "—".into())}</td>
                                                    </tr>
                                                }
                                            }).collect_view()}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        </div>
                    }.into_any()
                }}
            </div>
        </Protected>
    }
}
