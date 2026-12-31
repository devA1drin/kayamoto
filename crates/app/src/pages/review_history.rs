use crate::components::parallax_hero::ParallaxHero;
use crate::components::protected::Protected;
use crate::components::spaced_review::SpacedReview;
use crate::state::use_ctx;
use kayamoto_shared::content::get_subject;
use kayamoto_shared::generators::resolve_question;
use kayamoto_shared::quiz::{create_session, score_session};
use kayamoto_shared::storage::mistake_ids;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_navigate;

#[component]
pub fn ReviewPage() -> impl IntoView {
    let ctx = use_ctx();

    let practice_ids = move |ids: Vec<String>, label: &'static str| {
        if ids.is_empty() { return; }
        let now = js_sys::Date::now();
        let seed = ((now as u64) & 0x7fffffff) as u32;
        let sid = format!("rev-{:x}", now as u64);
        let sess = create_session(sid.clone(), label.into(), "mixed".into(), vec![], ids.into_iter().take(30).collect(), seed, now, None, None, None, true);
        ctx.update_store(|st| st.sessions.insert(0, sess));
        use_navigate()(&format!("/session/{sid}"), Default::default());
    };

    view! {
        <Protected>
            <div class="page">
                <ParallaxHero
                    form_code="FORM CC-05"
                    kicker="ITEMS FOR REVIEW"
                    title=ctx.tr("Review")
                    lead=ctx.tr("Mistakes are items whose latest submitted attempt was wrong; answer one correctly in a later set and it leaves this list. Bookmarks stay until you remove them.")
                    watermark="REV"
                />
                <div class="stack">
                    <SpacedReview compact=false />

                    <section class="feature-card px-steady">
                        <div class="row" style="justify-content:space-between;align-items:center">
                            <h2>{move || format!("{} ({})", ctx.tr("Mistakes"), mistake_ids(&ctx.store.get().sessions).len())}</h2>
                            <div class="row">
                                <A href="/review/print" attr:class="btn btn--small">{move || ctx.tr("Print my mistakes")}</A>
                                <button type="button" class="btn btn--primary btn--small" on:click=move |_| {
                                    let ids = mistake_ids(&ctx.store.get_untracked().sessions);
                                    practice_ids(ids, "Mistakes review");
                                }>{move || ctx.tr("Practice mistakes")}</button>
                            </div>
                        </div>
                        {move || {
                            let ids = mistake_ids(&ctx.store.get().sessions);
                            if ids.is_empty() {
                                view! { <p class="small muted">{ctx.tr("No mistakes in your queue yet.")}</p> }.into_any()
                            } else {
                                view! {
                                    <ul class="room-list">
                                        {ids.into_iter().take(40).filter_map(|id| resolve_question(&id)).map(|q| view! {
                                            <li>
                                                <span class="tag">{get_subject(&q.subject).map(|s| s.short.clone()).unwrap_or(q.subject)}</span>
                                                <span>{q.prompt}</span>
                                            </li>
                                        }).collect_view()}
                                    </ul>
                                }.into_any()
                            }
                        }}
                    </section>

                    <section class="feature-card px-steady">
                        <div class="row" style="justify-content:space-between;align-items:center">
                            <h2>{move || format!("{} ({})", ctx.tr("Bookmarks"), ctx.store.get().bookmarks.len())}</h2>
                            <button type="button" class="btn btn--small" on:click=move |_| {
                                let ids = ctx.store.get_untracked().bookmarks.clone();
                                practice_ids(ids, "Bookmarked items");
                            }>{move || ctx.tr("Practice bookmarks")}</button>
                        </div>
                        {move || {
                            let ids = ctx.store.get().bookmarks.clone();
                            if ids.is_empty() {
                                view! { <p class="small muted">{ctx.tr("No bookmarked items yet.")}</p> }.into_any()
                            } else {
                                view! {
                                    <ul class="room-list">
                                        {ids.into_iter().filter_map(|id| resolve_question(&id)).map(|q| view! {
                                            <li>
                                                <span class="tag">{get_subject(&q.subject).map(|s| s.short.clone()).unwrap_or(q.subject)}</span>
                                                <span>{q.prompt}</span>
                                            </li>
                                        }).collect_view()}
                                    </ul>
                                }.into_any()
                            }
                        }}
                    </section>
                </div>
            </div>
        </Protected>
    }
}

#[component]
pub fn ReviewPrintPage() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <Protected>
            <div class="page print-sheet px-steady">
                <div class="row no-print" style="margin-bottom:var(--space-3)">
                    <button type="button" class="btn btn--primary btn--small" on:click=move |_| {
                        if let Some(w) = web_sys::window() { let _ = w.print(); }
                    }>{move || ctx.tr("Print this sheet")}</button>
                    <A href="/review" attr:class="btn btn--quiet btn--small">{move || ctx.tr("Back to Review")}</A>
                </div>
                <div class="sheet-head">
                    <p class="control">"KAYA MO ’TO · PERSONAL MISTAKES & BOOKMARKS"</p>
                    <h1>{move || ctx.tr("My mistakes review sheet")}</h1>
                    <p class="sheet-summary">{move || ctx.tr("Missed and bookmarked items with correct answers and explanations.")}</p>
                </div>
                {move || {
                    let st = ctx.store.get();
                    let mut ids = mistake_ids(&st.sessions);
                    for b in &st.bookmarks { if !ids.contains(b) { ids.push(b.clone()); } }
                    if ids.is_empty() {
                        view! { <p class="muted">{ctx.tr("No mistakes or bookmarks to print yet.")}</p> }.into_any()
                    } else {
                        view! {
                            <ol class="mistake-list">
                                {ids.into_iter().filter_map(|id| resolve_question(&id)).map(|q| view! {
                                    <li class="mistake-item sheet-block">
                                        <p class="control">{get_subject(&q.subject).map(|s| s.short.clone()).unwrap_or(q.subject)}</p>
                                        <p><strong>{q.prompt}</strong></p>
                                        <p class="small"><strong>"Answer: "</strong>{q.choices.get(q.answer).cloned().unwrap_or_default()}</p>
                                        <p class="small muted">{q.explanation}</p>
                                    </li>
                                }).collect_view()}
                            </ol>
                        }.into_any()
                    }
                }}
            </div>
        </Protected>
    }
}

#[component]
pub fn HistoryPage() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <Protected>
            <div class="page">
                <ParallaxHero
                    form_code="FORM CC-06"
                    kicker="SESSION LEDGER"
                    title=ctx.tr("History")
                    lead=ctx.tr("Your submitted practice sets, full mocks, and in-progress sessions.")
                    watermark="LOG"
                />
                <section class="feature-card px-steady">
                    {move || {
                        let sessions = ctx.store.get().sessions.clone();
                        if sessions.is_empty() {
                            view! {
                                <p class="muted">{ctx.tr("No sessions yet.")}</p>
                                <A href="/practice" attr:class="btn btn--primary">{ctx.tr("Start a practice set")}</A>
                            }.into_any()
                        } else {
                            view! {
                                <div class="table-wrap">
                                    <table class="data-table">
                                        <thead><tr><th>"Set"</th><th>"Status"</th><th class="num">"Score"</th><th></th></tr></thead>
                                        <tbody>
                                            {sessions.into_iter().map(|s| {
                                                let sc = score_session(&s);
                                                let href = format!("/session/{}", s.id);
                                                let submitted = s.submitted_at.is_some();
                                                view! {
                                                    <tr>
                                                        <td>{s.label}</td>
                                                        <td><span class=if submitted { "tag tag--good" } else { "tag" }>{if submitted { "Submitted" } else { "Open" }}</span></td>
                                                        <td class="num">{if submitted { format!("{}/{} ({}%)", sc.correct, sc.total, sc.pct) } else { format!("{} items", s.question_ids.len()) }}</td>
                                                        <td><A href=href attr:class="btn btn--quiet btn--small">{if submitted { "Results" } else { "Resume" }}</A></td>
                                                    </tr>
                                                }
                                            }).collect_view()}
                                        </tbody>
                                    </table>
                                </div>
                            }.into_any()
                        }
                    }}
                </section>
            </div>
        </Protected>
    }
}
