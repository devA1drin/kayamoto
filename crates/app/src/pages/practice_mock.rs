use crate::components::parallax_hero::ParallaxHero;
use crate::components::protected::Protected;
use crate::state::use_ctx;
use kayamoto_shared::content::{get_subject, get_track, tracks};
use kayamoto_shared::features::{weak_question_ids, weak_topics};
use kayamoto_shared::quiz::{create_session, mock_time_sec, select_mock_questions, select_questions};
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_navigate;

#[component]
pub fn PracticePage() -> impl IntoView {
    let ctx = use_ctx();
    let track = RwSignal::new("cse-pro".to_string());
    let selected_subs = RwSignal::new(Vec::<String>::new());
    let count = RwSignal::new(10usize);
    let study_mode = RwSignal::new(true);
    let timed = RwSignal::new(false);
    let include_gen = RwSignal::new(true);

    let start = move |ev: web_sys::SubmitEvent| {
        ev.prevent_default();
        let tr = track.get_untracked();
        let subs = selected_subs.get_untracked();
        let c = count.get_untracked();
        let now = js_sys::Date::now();
        let seed = ((now as u64) & 0x7fffffff) as u32;
        let ids = select_questions(&tr, &subs, c, seed, include_gen.get_untracked());
        if ids.is_empty() { return; }
        let sid = format!("set-{:x}", now as u64);
        let limit = if timed.get_untracked() { Some((ids.len() as u64) * 75) } else { None };
        let label = format!("{} · {} items", get_track(&tr).map(|t| t.short.as_str()).unwrap_or("Practice"), ids.len());
        let sess = create_session(sid.clone(), label, tr, subs, ids, seed, now, limit, None, None, study_mode.get_untracked());
        ctx.update_store(|st| st.sessions.insert(0, sess));
        use_navigate()(&format!("/session/{sid}"), Default::default());
    };

    view! {
        <Protected>
            <div class="page">
                <ParallaxHero
                    form_code="FORM CC-02"
                    kicker="PRACTICE BUILDER"
                    title=ctx.tr("Build a practice set")
                    lead=ctx.tr("Choose your exam track, subjects, length, and study or exam mode.")
                    watermark="SET"
                />
                <form class="feature-card room-form px-steady" on:submit=start>
                    <label>
                        {move || ctx.tr("Exam track")}
                        <select on:change=move |e| { track.set(event_target_value(&e)); selected_subs.set(vec![]); }>
                            {tracks().iter().map(|t| view! {
                                <option value=t.id.clone() selected=move || track.get() == t.id>{t.name.clone()}</option>
                            }).collect_view()}
                        </select>
                    </label>
                    <fieldset>
                        <legend>{move || ctx.tr("Subjects (leave all unchecked for a balanced mix)")}</legend>
                        <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:6px">
                            {move || {
                                let tr_id = track.get();
                                let subs = get_track(&tr_id).map(|t| t.subjects.clone()).unwrap_or_default();
                                subs.into_iter().filter_map(|id| get_subject(&id)).map(|sub| {
                                    let sid = sub.id.clone();
                                    let sid2 = sid.clone();
                                    view! {
                                        <label style="display:inline-flex;align-items:center;gap:6px;font-weight:400">
                                            <input type="checkbox"
                                                prop:checked=move || selected_subs.get().contains(&sid)
                                                on:change=move |_| {
                                                    selected_subs.update(|list| {
                                                        if let Some(pos) = list.iter().position(|x| x == &sid2) { list.remove(pos); }
                                                        else { list.push(sid2.clone()); }
                                                    });
                                                }
                                            />
                                            {sub.short.clone()}
                                        </label>
                                    }
                                }).collect_view()
                            }}
                        </div>
                    </fieldset>
                    <div class="feature-grid">
                        <label>
                            {move || ctx.tr("Number of items")}
                            <select on:change=move |e| count.set(event_target_value(&e).parse().unwrap_or(10))>
                                <option value="10" selected=move || count.get() == 10>"10 items"</option>
                                <option value="20" selected=move || count.get() == 20>"20 items"</option>
                                <option value="30" selected=move || count.get() == 30>"30 items"</option>
                                <option value="50" selected=move || count.get() == 50>"50 items"</option>
                            </select>
                        </label>
                        <label>
                            {move || ctx.tr("Feedback mode")}
                            <select on:change=move |e| study_mode.set(event_target_value(&e) == "study")>
                                <option value="study" selected=move || study_mode.get()>"Study mode (instant Check + tutor)"</option>
                                <option value="exam" selected=move || !study_mode.get()>"Exam mode (feedback after submit)"</option>
                            </select>
                        </label>
                    </div>
                    <div class="row">
                        <label style="display:inline-flex;align-items:center;gap:6px;font-weight:400">
                            <input type="checkbox" prop:checked=move || timed.get() on:change=move |_| timed.update(|v| *v = !*v) />
                            {move || ctx.tr("Timed (~75s per item)")}
                        </label>
                        <label style="display:inline-flex;align-items:center;gap:6px;font-weight:400">
                            <input type="checkbox" prop:checked=move || include_gen.get() on:change=move |_| include_gen.update(|v| *v = !*v) />
                            {move || ctx.tr("Include generated numerical drills")}
                        </label>
                    </div>
                    <button type="submit" class="btn btn--primary">{move || ctx.tr("Start set")}</button>
                </form>
            </div>
        </Protected>
    }
}

#[component]
pub fn MockPage() -> impl IntoView {
    let ctx = use_ctx();

    let start_mock = move |track: &'static str, label: &'static str| {
        let now = js_sys::Date::now();
        let seed = ((now as u64) & 0x7fffffff) as u32;
        let ids = select_mock_questions(track, seed);
        let sid = format!("mock-{:x}", now as u64);
        let sess = create_session(sid.clone(), label.into(), track.into(), vec![], ids, seed, now, Some(mock_time_sec(track)), Some("mock".into()), None, false);
        ctx.update_store(|st| st.sessions.insert(0, sess));
        use_navigate()(&format!("/session/{sid}"), Default::default());
    };

    view! {
        <Protected>
            <div class="page">
                <ParallaxHero
                    form_code="FORM CC-03"
                    kicker="FULL-LENGTH TIMED MOCK"
                    title=ctx.tr("Full-length CSE mock")
                    lead=ctx.tr("Official test-proper length and time limit in exam mode: no instant feedback until you submit. The 20 personal-data EDQ items are not simulated.")
                    watermark="150"
                />
                <div class="feature-grid">
                    <section class="feature-card px-steady" data-track="cse-pro">
                        <p class="control">"SECOND LEVEL"</p>
                        <h2>"CSE Professional Mock"</h2>
                        <p><strong>"150 items · 3 hours 10 minutes (190 min)"</strong></p>
                        <p class="small muted">"Verbal (EN 30, FIL 25), Numerical (30), Analytical (30), General Info (35). Practice distribution; CSC does not publish per-subject counts."</p>
                        <button type="button" class="btn btn--primary" on:click=move |_| start_mock("cse-pro", "CSE Professional Full Mock")>
                            {move || ctx.tr("Start 150-item mock")}
                        </button>
                    </section>
                    <section class="feature-card px-steady" data-track="cse-sub">
                        <p class="control">"FIRST LEVEL · CLERICAL"</p>
                        <h2>"CSE Subprofessional Mock"</h2>
                        <p><strong>"145 items · 2 hours 40 minutes (160 min)"</strong></p>
                        <p class="small muted">"Verbal (EN 30, FIL 25), Numerical (30), Clerical Ability (30), General Info (30)."</p>
                        <button type="button" class="btn btn--primary" on:click=move |_| start_mock("cse-sub", "CSE Subprofessional Full Mock")>
                            {move || ctx.tr("Start 145-item mock")}
                        </button>
                    </section>
                </div>
            </div>
        </Protected>
    }
}

#[component]
pub fn DrillPage() -> impl IntoView {
    let ctx = use_ctx();

    let start_drill = move |_| {
        let ids = weak_question_ids(&ctx.store.get_untracked().sessions, 15);
        if ids.is_empty() { return; }
        let now = js_sys::Date::now();
        let seed = ((now as u64) & 0x7fffffff) as u32;
        let sid = format!("drill-{:x}", now as u64);
        let sess = create_session(sid.clone(), "Weak-topic drill".into(), "mixed".into(), vec![], ids, seed, now, None, None, None, true);
        ctx.update_store(|st| st.sessions.insert(0, sess));
        use_navigate()(&format!("/session/{sid}"), Default::default());
    };

    view! {
        <Protected>
            <div class="page">
                <ParallaxHero
                    form_code="FORM CC-04"
                    kicker="WEAK-TOPIC DRILL"
                    title=ctx.tr("Drill my weak topics")
                    lead=ctx.tr("Focused 15-item study set built from your lowest-scoring subtopics across completed sets and mocks.")
                    watermark="DRILL"
                />
                {move || {
                    let wt = weak_topics(&ctx.store.get().sessions);
                    if wt.is_empty() {
                        view! {
                            <section class="feature-card px-steady">
                                <p>{ctx.tr("Complete at least one practice set or mock first so we can identify your weakest subtopics.")}</p>
                                <A href="/practice" attr:class="btn btn--primary">{ctx.tr("Start a practice set")}</A>
                            </section>
                        }.into_any()
                    } else {
                        view! {
                            <section class="feature-card px-steady">
                                <h2>{ctx.tr("Your lowest-scoring subtopics")}</h2>
                                <div class="table-wrap">
                                    <table class="data-table">
                                        <thead><tr><th>"Subject"</th><th>"Subtopic"</th><th class="num">"Accuracy"</th></tr></thead>
                                        <tbody>
                                            {wt.into_iter().take(10).map(|w| {
                                                let pct = (100 * w.correct) / w.total.max(1);
                                                view! {
                                                    <tr>
                                                        <td>{get_subject(&w.subject).map(|s| s.short.clone()).unwrap_or(w.subject)}</td>
                                                        <td>{w.skill}</td>
                                                        <td class="num">{format!("{}/{} ({pct}%)", w.correct, w.total)}</td>
                                                    </tr>
                                                }
                                            }).collect_view()}
                                        </tbody>
                                    </table>
                                </div>
                                <button type="button" class="btn btn--primary" style="margin-top:1rem" on:click=start_drill>
                                    {ctx.tr("Start 15-item weak-topic drill")}
                                </button>
                            </section>
                        }.into_any()
                    }
                }}
            </div>
        </Protected>
    }
}
