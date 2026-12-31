use crate::components::parallax_hero::ParallaxHero;
use crate::state::use_ctx;
use gloo_net::http::Request;
use kayamoto_shared::features::{daily_question, daily_streak, manila_day_from_ms};
use kayamoto_shared::news::{filter_news, NewsReport};
use leptos::prelude::*;
use leptos_router::components::A;
use serde_json::{json, Value};

#[component]
pub fn DailyPage() -> impl IntoView {
    let ctx = use_ctx();
    let today = manila_day_from_ms(js_sys::Date::now());
    let q = daily_question(&today);
    let picked = RwSignal::new(None::<usize>);
    let result = RwSignal::new(None::<bool>);
    let share_msg = RwSignal::new(String::new());
    let err_msg = RwSignal::new(String::new());

    let today_sub = StoredValue::new(today.clone());
    let on_submit = move |_| {
        let Some(ans) = picked.get_untracked() else { return };
        let Some(u) = ctx.user.get_untracked() else {
            err_msg.set("Sign in to submit today’s daily question and build your streak.".into());
            return;
        };
        let d = today_sub.get_value();
        wasm_bindgen_futures::spawn_local(async move {
            let resp = Request::post("/api/daily")
                .header("Authorization", &format!("Bearer {}", u.access_token))
                .json(&json!({"day": d, "answer": ans}))
                .unwrap()
                .send().await;
            match resp {
                Ok(r) if r.ok() => {
                    let v: Value = r.json().await.unwrap_or_else(|_| json!({}));
                    let ok = v.get("correct").and_then(|x| x.as_bool()).unwrap_or(false);
                    result.set(Some(ok));
                    err_msg.set(String::new());
                    let d2 = d.clone();
                    ctx.update_store(|st| {
                        if !st.daily_days.contains(&d2) { st.daily_days.push(d2); st.daily_days.sort(); }
                    });
                }
                Ok(r) => {
                    let v: Value = r.json().await.unwrap_or_else(|_| json!({}));
                    err_msg.set(v.get("error").and_then(|x| x.as_str()).unwrap_or("Could not check answer.").to_string());
                }
                Err(_) => err_msg.set("Network error while checking today’s question.".into()),
            }
        });
    };

    let today_streak = StoredValue::new(today.clone());
    let today_share = today.clone();
    let on_share = move |_| {
        let text = format!("Kaya Mo ’To Daily Question ({}): https://kayamoto.vercel.app/daily", today_share);
        if let Some(w) = web_sys::window() {
            let clip = w.navigator().clipboard();
            let _ = clip.write_text(&text);
            share_msg.set("Copied daily question link.".into());
        }
    };

    view! {
        <div class="page">
            <ParallaxHero
                form_code="DAILY QUESTION"
                kicker="ASIA/MANILA"
                title=ctx.tr("Today’s daily question")
                lead=ctx.tr("One deterministic question for everyone each Manila day. A completed answer counts toward your streak, right or wrong.")
                watermark="DAY"
            />
            <section class="feature-card px-steady">
                <div class="row" style="justify-content:space-between;align-items:center">
                    <span class="control">{today_streak.get_value()}</span>
                    <span class="tag">
                        {move || {
                            let st = ctx.store.get();
                            format!("Streak: {} days", daily_streak(&st.sessions, &today_streak.get_value(), &st.daily_days))
                        }}
                    </span>
                </div>
                <h2 style="margin-top:0.75rem">{q.prompt.clone()}</h2>
                <ul class="choice-list">
                    {q.choices.iter().enumerate().map(|(i, c)| {
                        let letter = (b'A' + (i as u8)) as char;
                        view! {
                            <li>
                                <button type="button" class="choice-btn"
                                    aria-pressed=move || if picked.get() == Some(i) { "true" } else { "false" }
                                    disabled=move || result.get().is_some()
                                    on:click=move |_| picked.set(Some(i))>
                                    <span class="choice-letter">{letter.to_string()}</span>
                                    <span>{c.clone()}</span>
                                </button>
                            </li>
                        }
                    }).collect_view()}
                </ul>
                <div class="row">
                    {move || if ctx.user.get().is_some() {
                        view! {
                            <button type="button" class="btn btn--primary" disabled=move || picked.get().is_none() || result.get().is_some() on:click=on_submit>
                                {ctx.tr("Submit answer")}
                            </button>
                        }.into_any()
                    } else {
                        view! { <A href="/account?next=%2Fdaily" attr:class="btn btn--primary">{ctx.tr("Sign in to answer")}</A> }.into_any()
                    }}
                    <button type="button" class="btn" on:click=on_share>{move || ctx.tr("Share daily question")}</button>
                </div>
                {move || (!share_msg.get().is_empty()).then(|| view! { <p class="small muted" role="status">{share_msg.get()}</p> })}
                {move || (!err_msg.get().is_empty()).then(|| view! { <p class="note" role="alert">{err_msg.get()}</p> })}
                {move || result.get().map(|ok| view! {
                    <div class="note" aria-live="polite" style="margin-top:1rem">
                        <p><strong>{if ok { "Correct!" } else { "Not quite." }}</strong>" "{q.explanation.clone()}</p>
                    </div>
                })}
            </section>
        </div>
    }
}

#[component]
pub fn NewsPage() -> impl IntoView {
    let ctx = use_ctx();
    let report = RwSignal::new(None::<NewsReport>);
    let err = RwSignal::new(false);
    let agency = RwSignal::new("all".to_string());
    let all_agency = RwSignal::new(false);

    Effect::new(move |_| {
        wasm_bindgen_futures::spawn_local(async move {
            match Request::get("/api/news").send().await {
                Ok(r) if r.ok() => {
                    if let Ok(rep) = r.json::<NewsReport>().await { report.set(Some(rep)); }
                    else { err.set(true); }
                }
                _ => err.set(true),
            }
        });
    });

    view! {
        <div class="page">
            <ParallaxHero
                form_code="OFFICIAL BULLETIN"
                kicker="LIVE NEWS"
                title=ctx.tr("CSC & DICT examination notices")
                lead=ctx.tr("Official-domain headlines indexed from csc.gov.ph and dict.gov.ph. Cached on the CDN (~3 hours) and refreshed daily at 9:00 AM Asia/Manila.")
                watermark="NEWS"
            />
            <section class="feature-card px-steady" style="margin-bottom:var(--space-4)">
                <div class="row" style="flex-wrap:wrap;gap:8px;align-items:center">
                    {["all", "cse", "dict"].into_iter().map(|a| view! {
                        <button type="button" class="btn btn--small"
                            aria-pressed=move || if agency.get() == a { "true" } else { "false" }
                            on:click=move |_| agency.set(a.into())>
                            {match a { "cse" => "CSC", "dict" => "DICT", _ => "All" }}
                        </button>
                    }).collect_view()}
                    <label style="display:inline-flex;align-items:center;gap:6px;margin-left:auto">
                        <input type="checkbox" prop:checked=move || all_agency.get() on:change=move |_| all_agency.update(|v| *v = !*v) />
                        <span class="small">{move || ctx.tr("Include all agency news")}</span>
                    </label>
                </div>
            </section>
            {move || {
                if err.get() {
                    return view! { <section class="feature-card"><p>{ctx.tr("News needs an active internet connection. Please reconnect and reload.")}</p></section> }.into_any();
                }
                let Some(rep) = report.get() else {
                    return view! { <section class="feature-card"><p class="muted">{ctx.tr("Loading official-domain notices…")}</p></section> }.into_any();
                };
                let items: Vec<_> = filter_news(&rep.items, &agency.get(), all_agency.get()).into_iter().cloned().collect();
                view! {
                    <div class="stack px-steady">
                        <section class="feature-card">
                            <p class="small muted">{format!("Showing {} notices · last checked {}", items.len(), rep.checked_at)}</p>
                            {if items.is_empty() {
                                view! { <p class="muted">{ctx.tr("No matching notices in this filter. Try toggling 'Include all agency news'.")}</p> }.into_any()
                            } else {
                                view! {
                                    <ul class="room-list" style="margin-top:0.75rem">
                                        {items.into_iter().map(|it| view! {
                                            <li style="justify-content:space-between">
                                                <div>
                                                    <span class="tag">{it.source_domain}</span>" "
                                                    <a href=it.url target="_blank" rel="noreferrer">{it.title}" ↗"</a>
                                                </div>
                                                <span class="small muted">{it.published_at.unwrap_or_default()}</span>
                                            </li>
                                        }).collect_view()}
                                    </ul>
                                }.into_any()
                            }}
                        </section>
                        <section class="feature-card">
                            <h2>{ctx.tr("Source availability")}</h2>
                            <ul class="room-list">
                                {rep.sources.into_iter().map(|s| view! {
                                    <li>
                                        <strong>{s.name}</strong>
                                        {let cls = if s.state == "ok" { "tag tag--good" } else { "tag" }; view! { <span class=cls>{s.state}</span> }}
                                        <span class="small muted">{format!("{} items · {}", s.count, s.detail)}</span>
                                    </li>
                                }).collect_view()}
                            </ul>
                        </section>
                    </div>
                }.into_any()
            }}
        </div>
    }
}
