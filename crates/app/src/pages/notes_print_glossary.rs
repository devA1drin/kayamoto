use crate::components::parallax_hero::ParallaxHero;
use crate::state::use_ctx;
use kayamoto_shared::content::{get_subject, glossary, lesson_for, source_by_id, subjects};
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_params_map;

#[component]
pub fn NotesIndexPage() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-14"
                kicker="MY NOTES"
                title=ctx.tr("My lesson notes and highlights")
                lead=ctx.tr("Private to you. Saved on this device and synced to your account when signed in.")
                watermark="NOTE"
            />
            {move || {
                let notes = ctx.store.get().notes.clone();
                if notes.is_empty() {
                    view! {
                        <section class="feature-card px-steady">
                            <p class="muted">{ctx.tr("No notes saved yet. Open any subject lesson to write notes or highlight passages.")}</p>
                            <A href="/tracks/cse-professional" attr:class="btn btn--primary">{ctx.tr("Open a lesson")}</A>
                        </section>
                    }.into_any()
                } else {
                    let mut entries: Vec<_> = notes.into_iter().collect();
                    entries.sort_by(|a, b| a.0.cmp(&b.0));
                    view! {
                        <div class="stack px-steady">
                            {entries.into_iter().map(|(sid, note)| {
                                let title = get_subject(&sid).map(|s| s.title.clone()).unwrap_or(sid.clone());
                                view! {
                                    <section class="feature-card">
                                        <div class="row" style="justify-content:space-between;align-items:center">
                                            <h2>{title}</h2>
                                            <A href=format!("/learn/{sid}") attr:class="btn btn--small">{ctx.tr("Edit in lesson")}</A>
                                        </div>
                                        {(!note.text.is_empty()).then(|| view! { <p class="notes-preview">{note.text}</p> })}
                                        {(!note.highlights.is_empty()).then(|| view! {
                                            <ul class="notes-highlights">
                                                {note.highlights.into_iter().map(|h| view! { <li><mark>{h}</mark></li> }).collect_view()}
                                            </ul>
                                        })}
                                    </section>
                                }
                            }).collect_view()}
                        </div>
                    }.into_any()
                }
            }}
        </div>
    }
}

#[component]
pub fn PrintIndexPage() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-15"
                kicker="PRINT PACKS"
                title=ctx.tr("Printable one-page reviewer packs")
                lead=ctx.tr("One compact A4 sheet per subject built from this site’s verified lessons — plus a printable sheet of your own mistakes.")
                watermark="A4"
            />
            <div class="row" style="margin-bottom:var(--space-4)">
                <A href="/review/print" attr:class="btn btn--primary">{move || ctx.tr("Print my mistakes")}</A>
            </div>
            <div class="feature-grid px-steady">
                {subjects().iter().map(|s| view! {
                    <article class="feature-card">
                        <p class="control">{s.tracks.join(" · ").to_uppercase()}</p>
                        <h2>{s.title.clone()}</h2>
                        <p class="small muted">{s.scope.clone()}</p>
                        <A href=format!("/print/{}", s.id) attr:class="btn btn--small" attr:style="margin-top:0.5rem">{ctx.tr("Open 1-page sheet")}</A>
                    </article>
                }).collect_view()}
            </div>
        </div>
    }
}

#[component]
pub fn PrintSubjectPage() -> impl IntoView {
    let ctx = use_ctx();
    let params = use_params_map();

    view! {
        {move || {
            let sid = params.read().get("subject").unwrap_or_default();
            let (Some(sub), Some(lesson)) = (get_subject(&sid), lesson_for(&sid)) else {
                return view! { <div class="page"><h1>"Sheet not found"</h1><A href="/print" attr:class="btn">"All print packs"</A></div> }.into_any();
            };
            view! {
                <div class="page print-sheet px-steady">
                    <div class="row no-print" style="margin-bottom:var(--space-3)">
                        <button type="button" class="btn btn--primary btn--small" on:click=move |_| {
                            if let Some(w) = web_sys::window() { let _ = w.print(); }
                        }>{ctx.tr("Print this sheet")}</button>
                        <A href=format!("/learn/{}", sub.id) attr:class="btn btn--quiet btn--small">{ctx.tr("Full lesson")}</A>
                        <A href="/print" attr:class="btn btn--quiet btn--small">{ctx.tr("All print packs")}</A>
                    </div>
                    <div class="sheet-head">
                        <p class="control">{format!("KAYA MO ’TO · {} · FACTS REV. 2026-11-07", sub.tracks.join(" / ").to_uppercase())}</p>
                        <h1>{sub.title.clone()}</h1>
                        <p class="sheet-summary">{lesson.summary.clone()}</p>
                    </div>
                    <div class="sheet-cols">
                        {lesson.sections.iter().map(|sec| view! {
                            <section class="sheet-block">
                                <h2>{sec.heading.clone()}</h2>
                                {sec.paragraphs.iter().take(1).map(|p| view! { <p class="small">{p.clone()}</p> }).collect_view()}
                                {(!sec.points.is_empty()).then(|| view! {
                                    <ul class="small">{sec.points.iter().map(|pt| view! { <li>{pt.clone()}</li> }).collect_view()}</ul>
                                })}
                                {sec.table.as_ref().filter(|t| t.rows.len() <= 8).map(|tbl| view! {
                                    <table class="sheet-table">
                                        <thead><tr>{tbl.head.iter().map(|h| view! { <th>{h.clone()}</th> }).collect_view()}</tr></thead>
                                        <tbody>
                                            {tbl.rows.iter().map(|r| view! {
                                                <tr>{r.iter().map(|c| view! { <td>{c.clone()}</td> }).collect_view()}</tr>
                                            }).collect_view()}
                                        </tbody>
                                    </table>
                                })}
                            </section>
                        }).collect_view()}
                        {(!lesson.pitfalls.is_empty()).then(|| view! {
                            <section class="sheet-block sheet-traps">
                                <h2>"Common traps"</h2>
                                <ul class="small">{lesson.pitfalls.iter().map(|p| view! { <li>{p.clone()}</li> }).collect_view()}</ul>
                            </section>
                        })}
                        {lesson.examples.first().map(|ex| view! {
                            <section class="sheet-block">
                                <h2>"Worked example"</h2>
                                <p class="small"><strong>{ex.problem.clone()}</strong></p>
                                <ol class="small">{ex.steps.iter().map(|s| view! { <li>{s.clone()}</li> }).collect_view()}</ol>
                                <p class="small"><strong>"Answer: "</strong>{ex.answer.clone()}</p>
                            </section>
                        })}
                    </div>
                    <p class="small muted" style="margin-top:6px">
                        <strong>"Sources: "</strong>
                        {sub.source_ids.iter().filter_map(|id| source_by_id(id)).map(|s| s.title.clone()).collect::<Vec<_>>().join("; ")}
                        " · Independent study aid, not a CSC or DICT publication."
                    </p>
                </div>
            }.into_any()
        }}
    }
}

#[component]
pub fn GlossaryPage() -> impl IntoView {
    let ctx = use_ctx();
    let areas = [
        ("verbal", "Verbal & language"),
        ("numerical", "Numerical"),
        ("analytical", "Analytical & logic"),
        ("general", "Constitution & ethics"),
        ("ict", "ICT & programming"),
    ];
    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-18"
                kicker="TAGLISH GLOSSARY"
                title=ctx.tr("Glossary (English & Filipino)")
                lead=ctx.tr("General study definitions in plain English and Filipino. These same terms open as tap-and-hover tooltips inside lessons. Not official CSC or DICT definitions.")
                watermark="A–Z"
            />
            <div class="stack px-steady">
                {areas.into_iter().map(|(area_id, area_label)| {
                    let terms: Vec<_> = glossary().iter().filter(|g| g.area == area_id).collect();
                    view! {
                        <section class="feature-card glossary-area">
                            <h2>{area_label}</h2>
                            <dl class="glossary-list">
                                {terms.into_iter().map(|g| view! {
                                    <div>
                                        <dt><strong>{g.term.clone()}</strong></dt>
                                        <dd class="small" style="margin:4px 0 0">{g.en.clone()}</dd>
                                        <dd class="small muted" style="margin:4px 0 0;font-style:italic">{g.fil.clone()}</dd>
                                    </div>
                                }).collect_view()}
                            </dl>
                        </section>
                    }
                }).collect_view()}
            </div>
        </div>
    }
}
