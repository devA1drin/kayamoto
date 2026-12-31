use crate::state::use_ctx;
use kayamoto_shared::features::manila_day_from_ms;
use kayamoto_shared::generators::resolve_question;
use kayamoto_shared::quiz::create_session;
use kayamoto_shared::srs::{due_items, srs_schedule, upcoming_counts, MASTERED_STAGE};
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_navigate;
use std::collections::HashSet;

#[component]
pub fn SpacedReview(#[prop(default = false)] compact: bool) -> impl IntoView {
    let ctx = use_ctx();
    
    let summary = move || {
        let st = ctx.store.get();
        let today = manila_day_from_ms(js_sys::Date::now());
        let sched = srs_schedule(&st.sessions, &st.bookmarks);
        let due = due_items(&sched, &today);
        let mastered = sched.iter().filter(|i| i.stage >= MASTERED_STAGE).count();
        let counts = upcoming_counts(&sched, &today, 7);
        (due, sched.len(), mastered, counts)
    };

    let start_review = move || {
        let navigate = use_navigate();
        let (due, _, _, _) = summary();
        let ids: Vec<String> = due.into_iter().take(30).map(|i| i.id).collect();
        if ids.is_empty() { return; }
        let subjects: Vec<String> = ids.iter()
            .filter_map(|id| resolve_question(id).map(|q| q.subject))
            .collect::<HashSet<_>>().into_iter().collect();
        let now = js_sys::Date::now();
        let seed = ((now as u64) & 0x7fffffff) as u32;
        let sid = format!("srs-{:x}", now as u64);
        let sess = create_session(
            sid.clone(), "Spaced review".into(), "mixed".into(), subjects, ids, seed, now, None, None, None, true,
        );
        ctx.update_store(|st| st.sessions.insert(0, sess));
        navigate(&format!("/session/{sid}"), Default::default());
    };

    view! {
        <section class="feature-card px-steady">
            <p class="control">{move || ctx.tr("SPACED REPETITION")}</p>
            <h2>{move || ctx.tr("Due for review today")}</h2>
            {move || {
                let (due, total, mastered, counts) = summary();
                let due_n = due.len();
                let max_bar = counts.iter().copied().max().unwrap_or(1).max(1);
                view! {
                    <p><strong class="analytics-big">{due_n}</strong>" "{ctx.tr("items due")}</p>
                    {(!compact).then(|| view! {
                        <div class="srs-bars" aria-label="Upcoming 7 days">
                            {counts.into_iter().enumerate().map(|(i, c)| {
                                let pct = ((c * 100) / max_bar).max(if c > 0 { 12 } else { 4 });
                                let lbl = if i == 0 { "Today".to_string() } else { format!("+{i}") };
                                view! {
                                    <div class="srs-bar">
                                        <div class="srs-bar-fill" style=format!("height:{pct}%")></div>
                                        <span class="small muted">{lbl}</span>
                                        <strong class="small">{c}</strong>
                                    </div>
                                }
                            }).collect_view()}
                        </div>
                        <p class="small muted">{format!("{total} ")} {ctx.tr("items scheduled")}" · "{format!("{mastered} ")} {ctx.tr("mastered")}</p>
                    })}
                    <div class="row">
                        {if ctx.user.get().is_none() {
                            view! { <A href="/account?next=%2Freview" attr:class="btn btn--primary">{ctx.tr("Sign up to start your review")}</A> }.into_any()
                        } else if due_n > 0 {
                            view! { <button type="button" class="btn btn--primary" on:click=move |_| start_review()>{ctx.tr("Start spaced review")}</button> }.into_any()
                        } else {
                            view! { <button type="button" class="btn" disabled=true>{ctx.tr("Nothing due today")}</button> }.into_any()
                        }}
                    </div>
                    {(!compact).then(|| view! {
                        <p class="small muted" style="margin-top:8px">{ctx.tr("Missed and bookmarked items return after 1, 3, 7 and 21 days. A miss restarts the ladder; answering correctly before the due day does not move it forward. Up to 30 due items per review.")}</p>
                    })}
                }
            }}
        </section>
    }
}
