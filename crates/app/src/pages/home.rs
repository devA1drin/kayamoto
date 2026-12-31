use crate::components::parallax_hero::{ParallaxBand, ParallaxHero};
use crate::components::spaced_review::SpacedReview;
use crate::state::use_ctx;
use gloo_net::http::Request;
use kayamoto_shared::content::sources_data;
use kayamoto_shared::features::{daily_question, daily_streak, manila_day_from_ms, weak_topics};
use kayamoto_shared::news::{filter_news, NewsReport};
use kayamoto_shared::quiz::{create_session, mock_time_sec, select_mock_questions, select_questions};
use kayamoto_shared::storage::mistake_ids;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_navigate;

#[component]
pub fn HomePage() -> impl IntoView {
    let ctx = use_ctx();
        let news = RwSignal::new(None::<NewsReport>);

    Effect::new(move |_| {
        wasm_bindgen_futures::spawn_local(async move {
            if let Ok(r) = Request::get("/api/news").send().await {
                if let Ok(rep) = r.json::<NewsReport>().await {
                    news.set(Some(rep));
                }
            }
        });
    });

    let today = manila_day_from_ms(js_sys::Date::now());
    let dq = daily_question(&today);

    let quick_10 = move |track: &'static str, label: &'static str| {
        let navigate = use_navigate();
        if ctx.user.get_untracked().is_none() {
            navigate("/account?next=%2Fpractice", Default::default());
            return;
        }
        let now = js_sys::Date::now();
        let seed = ((now as u64) & 0x7fffffff) as u32;
        let ids = select_questions(track, &[], 10, seed, true);
        let sid = format!("q10-{:x}", now as u64);
        let sess = create_session(sid.clone(), label.into(), track.into(), vec![], ids, seed, now, None, None, None, true);
        ctx.update_store(|st| st.sessions.insert(0, sess));
        navigate(&format!("/session/{sid}"), Default::default());
    };

    let full_mock = move |track: &'static str, label: &'static str| {
        let navigate = use_navigate();
        if ctx.user.get_untracked().is_none() {
            navigate("/account?next=%2Fmock", Default::default());
            return;
        }
        let now = js_sys::Date::now();
        let seed = ((now as u64) & 0x7fffffff) as u32;
        let ids = select_mock_questions(track, seed);
        let sid = format!("mock-{:x}", now as u64);
        let sess = create_session(sid.clone(), label.into(), track.into(), vec![], ids, seed, now, Some(mock_time_sec(track)), Some("mock".into()), None, false);
        ctx.update_store(|st| st.sessions.insert(0, sess));
        navigate(&format!("/session/{sid}"), Default::default());
    };

    let side_meta = view! {
        <table class="meta-table">
            <tbody>
                <tr><th>"Facts checked"</th><td>{sources_data().last_verified.clone()}</td></tr>
                <tr><th>"Practice items"</th><td>"283 written + generated drills"</td></tr>
                <tr><th>"Your data"</th><td>"Private account + local cache"</td></tr>
                <tr><th>"Status"</th><td><span class="tag tag--ochre">"UNOFFICIAL"</span></td></tr>
            </tbody>
        </table>
    }.into_any();

    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-00"
                kicker="EXAMINEE'S STUDY DESK"
                title=ctx.tr("Three exams. One desk to review for them.")
                lead=ctx.tr("Notes for every subject, short sets with explanations, and full-length timed mocks for the Career Service Examination — plus written and hands-on practice for the DICT ICT Proficiency exam.")
                watermark="00"
                side=side_meta
            />

            <div class="feature-grid">
                <section class="feature-card px-steady">
                    <p class="control">{today.clone()}" · ASIA/MANILA"</p>
                    <h2>{move || ctx.tr("Daily question")}</h2>
                    <p class="small">
                        {move || {
                            let st = ctx.store.get();
                            let streak = daily_streak(&st.sessions, &today, &st.daily_days);
                            format!("{} {streak} {}.", ctx.tr("One question for everyone today. Streak:"), ctx.tr("days"))
                        }}
                    </p>
                    <p><strong>{dq.prompt.clone()}</strong></p>
                    <div class="row">
                        <A href="/daily" attr:class="btn btn--primary">{move || ctx.tr("Open today’s question")}</A>
                    </div>
                </section>

                <SpacedReview compact=true />
            </div>

            <section class="feature-card px-steady" style="margin-bottom:var(--space-4)">
                <p class="control">{move || ctx.tr("PERSONAL STUDY FILE")}</p>
                <h2>{move || ctx.tr("Drill my weak topics")}</h2>
                {move || {
                    let wt = weak_topics(&ctx.store.get().sessions);
                    if wt.is_empty() {
                        view! { <p class="small muted">{ctx.tr("Complete a practice set or mock first. Your weak topics will appear here.")}</p> }.into_any()
                    } else {
                        let top: Vec<String> = wt.iter().take(3).map(|w| format!("{}: {}/{}", w.skill, w.correct, w.total)).collect();
                        view! {
                            <p class="small muted">{top.join(" · ")}</p>
                            <A href="/drill" attr:class="btn btn--primary">{ctx.tr("Drill my weak topics")}</A>
                        }.into_any()
                    }
                }}
            </section>

            <ParallaxBand
                label=ctx.tr("EXAM TRACKS — CHOOSE YOUR BOOKLET")
                right=view! { <A href="/analytics" attr:class="btn btn--small">{move || ctx.tr("Analytics")}</A> }.into_any()
            />

            <div class="desk-tracks">
                <article class="card-pro" data-track="cse-pro">
                    <div>
                        <p class="control" style="color:#d6e0f5">"BOOKLET P · SECOND LEVEL"</p>
                        <h2 style="font-size:2rem;margin:0.4rem 0">"CSE Professional"</h2>
                        <p>"150 scored + 20 EDQ · 3 hours 10 minutes (190 min)"</p>
                        <p class="small" style="color:#c8d5ee">"Verbal (EN/FIL), Numerical, Analytical, General Information."</p>
                    </div>
                    <div class="row">
                        <A href="/tracks/cse-professional" attr:class="btn btn-gold">{move || ctx.tr("Open booklet")}</A>
                        <button type="button" class="btn btn-ghost-light" on:click=move |_| quick_10("cse-pro", "CSE Professional Quick 10")>"Quick 10"</button>
                        <button type="button" class="btn btn-ghost-light" on:click=move |_| full_mock("cse-pro", "CSE Professional Full Mock")>{move || ctx.tr("Full mock")}</button>
                    </div>
                </article>

                <div class="desk-tracks-right">
                    <article class="card-sub" data-track="cse-sub">
                        <p class="control" style="color:var(--sub-kicker, #84301a)">"CSE · S · FIRST LEVEL · CLERICAL"</p>
                        <h2>"CSE Subprofessional"</h2>
                        <p class="small">"145 scored + 20 EDQ · 2 hours 40 minutes (160 min). Adds Clerical Ability: filing and spelling."</p>
                        <div class="row" style="margin-top:0.75rem">
                            <A href="/tracks/cse-subprofessional" attr:class="btn btn--primary">{move || ctx.tr("Open the drawer")}</A>
                            <button type="button" class="btn" on:click=move |_| quick_10("cse-sub", "CSE Subprofessional Quick 10")>"Quick 10"</button>
                            <button type="button" class="btn" on:click=move |_| full_mock("cse-sub", "CSE Subprofessional Full Mock")>{move || ctx.tr("Full mock")}</button>
                        </div>
                    </article>

                    <article class="card-dict" data-track="dict">
                        <p class="control" style="color:#84d6b9">"ict-proficiency · 2023 guidance"</p>
                        <h2>"DICT ICT Proficiency"</h2>
                        <p class="small">"1> Diagnostic written exam · 2> Hands-on coding certification (16 briefs + IDE)."</p>
                        <div class="row" style="margin-top:0.75rem">
                            <A href="/tracks/dict" attr:class="btn btn-term">"open track"</A>
                            <button type="button" class="btn btn-term-ghost" on:click=move |_| quick_10("dict", "DICT Written Quick 10")>"quick 10"</button>
                            <A href="/hands-on" attr:class="btn btn-term-ghost">"hands-on briefs"</A>
                        </div>
                    </article>
                </div>
            </div>

            <section class="feature-card px-steady" style="margin:var(--space-5) 0">
                <div class="row" style="justify-content:space-between;align-items:center">
                    <h2>{move || ctx.tr("Bulletin board")}</h2>
                    <A href="/news" attr:class="btn btn--quiet btn--small">{move || ctx.tr("All notices →")}</A>
                </div>
                {move || match news.get() {
                    None => view! { <p class="small muted">{ctx.tr("Checking official-domain notices…")}</p> }.into_any(),
                    Some(rep) => {
                        let top: Vec<_> = filter_news(&rep.items, "all", false).into_iter().take(3).cloned().collect();
                        if top.is_empty() {
                            view! { <p class="small muted">{ctx.tr("No current exam notices in the available feed.")}</p> }.into_any()
                        } else {
                            view! {
                                <div class="feature-grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
                                    {top.into_iter().map(|item| view! {
                                        <div class="analytics-tile">
                                            <p class="control">{item.source_domain}</p>
                                            <p><a href=item.url target="_blank" rel="noreferrer">{item.title}" ↗"</a></p>
                                            <p class="small muted">"Official-domain result · opens via Google News"</p>
                                        </div>
                                    }).collect_view()}
                                </div>
                            }.into_any()
                        }
                    }
                }}
            </section>

            <div class="feature-grid">
                <section class="feature-card px-steady">
                    <div class="row" style="justify-content:space-between">
                        <h2>{move || ctx.tr("Review queue")}</h2>
                        <A href="/history" attr:class="btn btn--quiet btn--small">{move || ctx.tr("All history")}</A>
                    </div>
                    {move || {
                        let st = ctx.store.get();
                        let m = mistake_ids(&st.sessions).len();
                        let b = st.bookmarks.len();
                        view! {
                            <ul class="room-list">
                                <li><span>{ctx.tr("Mistakes to revisit")}</span><strong class="num">{m}</strong><A href="/review">{ctx.tr("Review")}</A></li>
                                <li><span>{ctx.tr("Bookmarked items")}</span><strong class="num">{b}</strong><A href="/review">{ctx.tr("Open")}</A></li>
                                <li><span>{ctx.tr("Saved lesson notes")}</span><strong class="num">{st.notes.len()}</strong><A href="/notes">{ctx.tr("My notes")}</A></li>
                            </ul>
                        }
                    }}
                </section>
                <section class="feature-card px-steady">
                    <p class="control">{move || ctx.tr("INSTRUCTIONS TO THE EXAMINEE")}</p>
                    <ol class="small">
                        <li>{move || ctx.tr("Read one subject’s notes. Each lesson has rules, worked examples and common traps.")}</li>
                        <li>{move || ctx.tr("Do a 10-item set on that subject. Untimed first; aim for understanding.")}</li>
                        <li>{move || ctx.tr("Read every explanation, including for items you got right. A lucky guess is still a gap.")}</li>
                        <li>{move || ctx.tr("Retry your mistakes a day later, then move to timed sets at the official pace and a full-length mock.")}</li>
                    </ol>
                </section>
            </div>
        </div>
    }
}
