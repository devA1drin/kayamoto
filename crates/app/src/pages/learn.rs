use crate::components::glossary::Glossed;
use crate::components::lesson_notes::LessonNotes;
use crate::components::parallax_hero::ParallaxHero;
use crate::state::use_ctx;
use kayamoto_shared::content::{get_subject, lesson_for, source_by_id};
use kayamoto_shared::glossary::glossary_areas_for;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_params_map;

#[component]
pub fn LearnPage() -> impl IntoView {
    let ctx = use_ctx();
    let params = use_params_map();

    view! {
        {move || {
            let sid = params.read().get("subject").unwrap_or_default();
            let (Some(sub), Some(lesson)) = (get_subject(&sid), lesson_for(&sid)) else {
                return view! {
                    <div class="page"><h1>"Lesson not found"</h1><A href="/" attr:class="btn">"Back to study desk"</A></div>
                }.into_any();
            };
            let areas = glossary_areas_for(&sub.id);
            let print_href = format!("/print/{}", sub.id);
            let track_attr: &'static str = if sub.tracks.iter().any(|t| t == "dict") { "dict" }
                else if sub.tracks.len() == 1 && sub.tracks[0] == "cse-sub" { "cse-sub" }
                else { "cse-pro" };

            view! {
                <div class="page" data-track=track_attr>
                    <ParallaxHero
                        form_code="LESSON NOTES"
                        kicker="SUBJECT REVIEWER"
                        title=sub.title.clone()
                        lead=lesson.summary.clone()
                        watermark="§"
                        track=track_attr
                    />

                    <div class="row no-print" style="margin-bottom:var(--space-4)">
                        <A href="/practice" attr:class="btn btn--primary btn--small">{ctx.tr("Practice this subject")}</A>
                        <A href=print_href attr:class="btn btn--small">{ctx.tr("1-page print sheet")}</A>
                        <A href="/glossary" attr:class="btn btn--quiet btn--small">{ctx.tr("Glossary")}</A>
                    </div>

                    <article class="stack px-steady" data-note-scope=sub.id.clone()>
                        {lesson.sections.iter().enumerate().map(|(i, sec)| {
                            let ar = areas.clone();
                            view! {
                                <section class="feature-card">
                                    <p class="control">{format!("§{}", i + 1)}</p>
                                    <h2>{sec.heading.clone()}</h2>
                                    {sec.paragraphs.iter().map(|p| {
                                        let a = ar.clone();
                                        view! { <p><Glossed text=p.clone() areas=a /></p> }
                                    }).collect_view()}
                                    {(!sec.points.is_empty()).then(|| view! {
                                        <ul>
                                            {sec.points.iter().map(|pt| {
                                                let a = ar.clone();
                                                view! { <li><Glossed text=pt.clone() areas=a /></li> }
                                            }).collect_view()}
                                        </ul>
                                    })}
                                    {sec.table.as_ref().map(|tbl| view! {
                                        <div class="table-wrap">
                                            <table class="data-table">
                                                <thead><tr>{tbl.head.iter().map(|h| view! { <th>{h.clone()}</th> }).collect_view()}</tr></thead>
                                                <tbody>
                                                    {tbl.rows.iter().map(|r| view! {
                                                        <tr>{r.iter().map(|c| view! { <td>{c.clone()}</td> }).collect_view()}</tr>
                                                    }).collect_view()}
                                                </tbody>
                                            </table>
                                        </div>
                                    })}
                                </section>
                            }
                        }).collect_view()}

                        {(!lesson.examples.is_empty()).then(|| view! {
                            <section class="feature-card">
                                <h2>{ctx.tr("Worked examples")}</h2>
                                {lesson.examples.iter().map(|ex| view! {
                                    <div style="margin-bottom:1rem;padding-bottom:1rem;border-bottom:1px solid var(--rule)">
                                        <p><strong>{ex.problem.clone()}</strong></p>
                                        <ol>{ex.steps.iter().map(|st| view! { <li>{st.clone()}</li> }).collect_view()}</ol>
                                        <p class="small"><strong>"Answer: "</strong>{ex.answer.clone()}</p>
                                    </div>
                                }).collect_view()}
                            </section>
                        })}

                        {(!lesson.pitfalls.is_empty()).then(|| view! {
                            <section class="feature-card">
                                <h2>{ctx.tr("Common traps")}</h2>
                                <ul>
                                    {lesson.pitfalls.iter().map(|pf| {
                                        let a = areas.clone();
                                        view! { <li><Glossed text=pf.clone() areas=a /></li> }
                                    }).collect_view()}
                                </ul>
                            </section>
                        })}

                        <section class="feature-card">
                            <p class="small muted">
                                <strong>"Coverage sources: "</strong>
                                {sub.source_ids.iter().filter_map(|id| source_by_id(id)).map(|src| src.title.clone()).collect::<Vec<_>>().join("; ")}
                                " · "<A href="/sources">{ctx.tr("See all sources")}</A>
                            </p>
                        </section>

                        <LessonNotes subject=sub.id.clone() title=sub.short.clone() />
                    </article>
                </div>
            }.into_any()
        }}
    }
}
