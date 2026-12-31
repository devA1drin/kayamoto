use crate::components::parallax_hero::ParallaxHero;
use crate::state::{local_get, local_set, use_ctx};
use crate::supabase;
use kayamoto_shared::auth_paths::{safe_next_path, SERVICE_UNAVAILABLE_MESSAGE};
use kayamoto_shared::content::sources_data;
use kayamoto_shared::features::{clean_display_name, normalize_org, valid_username};
use kayamoto_shared::storage::StoredState;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::{use_navigate, use_query_map};
use serde_json::{json, Value};

#[component]
pub fn AccountPage() -> impl IntoView {
    let ctx = use_ctx();
    let query = use_query_map();
    let mode = RwSignal::new("signin".to_string());
    let email = RwSignal::new(String::new());
    let password = RwSignal::new(String::new());
    let uname = RwSignal::new(String::new());
    let uname_status = RwSignal::new(String::new());
    let msg = RwSignal::new(String::new());
    let busy = RwSignal::new(false);

    let service_down = move || query.read().get("service").as_deref() == Some("unavailable") || ctx.service_unreachable.get();

    let check_uname = move |_| {
        let u = uname.get_untracked();
        if !valid_username(&u) {
            uname_status.set("Use 3–20 letters, numbers, _ or .".into());
            return;
        }
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rpc("username_available", json!({"p_username": u}), None).await {
                Ok(Value::Bool(true)) => uname_status.set("Available!".into()),
                Ok(Value::Bool(false)) => uname_status.set("Already taken.".into()),
                _ => uname_status.set("Could not verify right now.".into()),
            }
        });
    };

    let on_submit = move |ev: web_sys::SubmitEvent| {
        ev.prevent_default();
        let em = email.get_untracked().trim().to_string();
        let pw = password.get_untracked();
        let next = safe_next_path(query.read_untracked().get("next").as_deref());
        let nav = use_navigate();
        busy.set(true);
        msg.set(String::new());
        if mode.get_untracked() == "signup" {
            let un = uname.get_untracked().trim().to_string();
            if !valid_username(&un) {
                msg.set("Choose a valid username (3–20 letters, numbers, _ or .).".into());
                busy.set(false);
                return;
            }
            let origin = web_sys::window().and_then(|w| w.location().origin().ok()).unwrap_or_else(|| "https://kayamoto.vercel.app".into());
            let redirect_to = format!("{origin}/account");
            wasm_bindgen_futures::spawn_local(async move {
                match supabase::sign_up(&em, &pw, &un, &redirect_to).await {
                    Ok(Some(u)) => {
                        ctx.username.set(u.username.clone());
                        ctx.user.set(Some(u));
                        nav(&next, Default::default());
                    }
                    Ok(None) => msg.set("Check your email for the confirmation link, then return here to sign in.".into()),
                    Err(e) => msg.set(e),
                }
                busy.set(false);
            });
        } else {
            wasm_bindgen_futures::spawn_local(async move {
                match supabase::sign_in_password(&em, &pw).await {
                    Ok(u) => {
                        let uid = u.id.clone();
                        let tok = u.access_token.clone();
                        let meta = u.username.clone();
                        ctx.user.set(Some(u));
                        let prof = supabase::fetch_profile_username(&uid, &tok).await.or(meta);
                        ctx.username.set(prof);
                        nav(&next, Default::default());
                    }
                    Err(e) => msg.set(e),
                }
                busy.set(false);
            });
        }
    };

    let export_json = move |_| {
        if let Ok(json_str) = serde_json::to_string_pretty(&ctx.store.get_untracked()) {
            if let Some(w) = web_sys::window() {
                let _ = w.navigator().clipboard().write_text(&json_str);
                msg.set("Progress JSON copied to clipboard.".into());
            }
        }
    };

    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-01"
                kicker="STUDY ACCOUNT"
                title=ctx.tr("Account")
                lead=ctx.tr("Sign in to practise, take full mocks, sync notes and join study rooms. Your study history stays private to your account.")
                watermark="ID"
            />
            {move || (service_down() && ctx.user.get().is_none()).then(|| view! {
                <section class="feature-card note" role="alert" style="margin-bottom:var(--space-4)">
                    <h2>{ctx.tr("Sign-in service unreachable")}</h2>
                    <p>{ctx.tr(SERVICE_UNAVAILABLE_MESSAGE)}</p>
                </section>
            })}

            {move || match ctx.user.get() {
                Some(u) => { let tok_s = StoredValue::new(u.access_token.clone()); view! {
                    <div class="stack px-steady">
                        <section class="feature-card">
                            <h2>{format!("Signed in as @{}", ctx.username.get().unwrap_or_else(|| "member".into()))}</h2>
                            <p class="small muted">{u.email.unwrap_or_default()}</p>
                            <div class="row" style="margin-top:0.75rem">
                                <A href="/practice" attr:class="btn btn--primary">{ctx.tr("New set")}</A>
                                <button type="button" class="btn" on:click=move |_| {
                                    let tok = tok_s.get_value();
                                    wasm_bindgen_futures::spawn_local(async move {
                                        supabase::sign_out(&tok).await;
                                        ctx.user.set(None);
                                        ctx.username.set(None);
                                    });
                                }>{ctx.tr("Sign out")}</button>
                            </div>
                        </section>
                        <section class="feature-card">
                            <h2>{ctx.tr("Your study data")}</h2>
                            <div class="row">
                                <button type="button" class="btn btn--small" on:click=export_json>{ctx.tr("Copy backup JSON")}</button>
                                <button type="button" class="btn btn--quiet btn--small" on:click=move |_| {
                                    ctx.update_store(|st| *st = StoredState::default());
                                    msg.set("Local study data cleared.".into());
                                }>{ctx.tr("Reset local progress")}</button>
                            </div>
                            {move || (!msg.get().is_empty()).then(|| view! { <p class="small" role="status">{msg.get()}</p> })}
                        </section>
                    </div>
                }.into_any() },
                None => view! {
                    <form class="feature-card room-form px-steady" on:submit=on_submit>
                        <div class="row">
                            <button type="button" class="btn btn--small" aria-pressed=move || if mode.get() == "signin" { "true" } else { "false" }
                                on:click=move |_| mode.set("signin".into())>{ctx.tr("Sign in")}</button>
                            <button type="button" class="btn btn--small" aria-pressed=move || if mode.get() == "signup" { "true" } else { "false" }
                                on:click=move |_| mode.set("signup".into())>{ctx.tr("Create account")}</button>
                        </div>
                        {move || (mode.get() == "signup").then(|| view! {
                            <label>
                                {ctx.tr("Username (3–20 characters)")}
                                <input required=true minlength="3" maxlength="20" placeholder="e.g. juan_review"
                                    prop:value=move || uname.get()
                                    on:input=move |e| uname.set(event_target_value(&e))
                                    on:blur=check_uname />
                                {(!uname_status.get().is_empty()).then(|| view! { <span class="small muted">{uname_status.get()}</span> })}
                            </label>
                        })}
                        <label>
                            {ctx.tr("Email")}
                            <input type="email" required=true prop:value=move || email.get() on:input=move |e| email.set(event_target_value(&e)) />
                        </label>
                        <label>
                            {ctx.tr("Password")}
                            <input type="password" required=true minlength="6" prop:value=move || password.get() on:input=move |e| password.set(event_target_value(&e)) />
                        </label>
                        <button type="submit" class="btn btn--primary" disabled=move || busy.get()>
                            {move || if mode.get() == "signup" { ctx.tr("Create account") } else { ctx.tr("Sign in") }}
                        </button>
                        {move || (!msg.get().is_empty()).then(|| view! { <p class="note" role="status">{msg.get()}</p> })}
                    </form>
                }.into_any()
            }}
        </div>
    }
}

#[component]
pub fn LeaderboardPage() -> impl IntoView {
    let ctx = use_ctx();
    let org = RwSignal::new(String::new());
    let name = RwSignal::new(String::new());
    let rows = RwSignal::new(Vec::<Value>::new());
    let joined = RwSignal::new(false);
    let msg = RwSignal::new(String::new());
    let busy = RwSignal::new(false);

    let load = move |_| {
        let norm = normalize_org(&org.get_untracked());
        if norm.len() < 2 || norm.len() > 80 { msg.set("Enter a school or organization name (2–80 characters).".into()); return; }
        busy.set(true);
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rpc("org_leaderboard", json!({"p_org": norm}), None).await {
                Ok(Value::Array(arr)) => {
                    let n = arr.len();
                    rows.set(arr);
                    msg.set(format!("Showing {n} opted-in members for {norm}."));
                }
                _ => msg.set("Leaderboard unavailable. Your study progress is safe.".into()),
            }
            busy.set(false);
        });
    };

    let join = move |_| {
        let Some(u) = ctx.user.get_untracked() else { return };
        let uname = ctx.username.get_untracked().unwrap_or_default();
        let disp = if name.get_untracked().trim().is_empty() { uname } else { name.get_untracked().trim().to_string() };
        let norm = normalize_org(&org.get_untracked());
        if !clean_display_name(&disp) || disp.contains('@') || norm.len() < 2 || norm.len() > 80 {
            msg.set("Choose a respectful display name without an email address, and a school name (2–80 characters).".into());
            return;
        }
        busy.set(true);
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rest_upsert("leaderboard_profiles?on_conflict=user_id", json!({"user_id": u.id, "display_name": disp, "org": norm}), &u.access_token).await {
                Ok(()) => { joined.set(true); msg.set("You opted in. Only your username, display name and weekly practice totals are public in this organization.".into()); }
                Err(_) => msg.set("Could not save participation. Check the name and connection.".into()),
            }
            busy.set(false);
        });
    };

    let leave = move |_| {
        let Some(u) = ctx.user.get_untracked() else { return };
        busy.set(true);
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rest_delete(&format!("leaderboard_profiles?user_id=eq.{}", u.id), &u.access_token).await {
                Ok(()) => { joined.set(false); rows.set(vec![]); msg.set("Opted out. Your leaderboard membership and score entries were deleted.".into()); }
                Err(_) => msg.set("Could not opt out. Please retry while online.".into()),
            }
            busy.set(false);
        });
    };

    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-12"
                kicker="COMMUNITY"
                title=ctx.tr("Organization leaderboard")
                lead=ctx.tr("Weekly practice totals reset Monday at 12:00 AM Asia/Manila. Opt-in and self-reported only; no email addresses are shown.")
                watermark="ORG"
            />
            <div class="stack px-steady">
                <section class="feature-card room-form">
                    <p class="note">{move || ctx.tr("Opt-in and self-reported practice only. Not verified exam scores, not an official school competition.")}</p>
                    <label>{move || ctx.tr("Organization / school")}<input maxlength="80" placeholder="e.g. sample university" prop:value=move || org.get() on:input=move |e| org.set(event_target_value(&e)) /></label>
                    <div class="row">
                        <button type="button" class="btn" disabled=move || busy.get() on:click=load>{move || ctx.tr("View organization board")}</button>
                    </div>
                    {move || if ctx.user.get().is_some() {
                        view! {
                            <label>{ctx.tr("Public display name")}<input maxlength="40" prop:value=move || name.get() on:input=move |e| name.set(event_target_value(&e)) /></label>
                            <div class="row">
                                <button type="button" class="btn btn--primary" disabled=move || busy.get() on:click=join>
                                    {move || if joined.get() { ctx.tr("Update my participation") } else { ctx.tr("I agree — opt in to this board") }}
                                </button>
                                {move || joined.get().then(|| view! {
                                    <button type="button" class="btn" disabled=move || busy.get() on:click=leave>{ctx.tr("Opt out and delete my entries")}</button>
                                })}
                            </div>
                        }.into_any()
                    } else {
                        view! { <A href="/account?next=%2Fleaderboard" attr:class="btn">{ctx.tr("Sign in to opt in")}</A> }.into_any()
                    }}
                    <p role="status" class="small">{move || msg.get()}</p>
                </section>
                <section class="feature-card">
                    <h2>{move || ctx.tr("Weekly practice ledger")}</h2>
                    {move || {
                        let r = rows.get();
                        if r.is_empty() {
                            view! { <p class="small muted">{ctx.tr("No members loaded. Enter an organization to view real opted-in entries.")}</p> }.into_any()
                        } else {
                            view! {
                                <div class="table-wrap"><table class="data-table">
                                    <thead><tr><th>"Member"</th><th class="num">"Practice correct"</th><th class="num">"Mock best"</th></tr></thead>
                                    <tbody>
                                        {r.into_iter().map(|e| view! {
                                            <tr>
                                                <td>{e.get("display_name").and_then(|x| x.as_str()).unwrap_or("").to_string()}" @"<small>{e.get("username").and_then(|x| x.as_str()).unwrap_or("").to_string()}</small></td>
                                                <td class="num">{e.get("practice_correct").and_then(|x| x.as_u64()).unwrap_or(0)}</td>
                                                <td class="num">{e.get("mock_best").and_then(|x| x.as_u64()).map(|v| format!("{v}%")).unwrap_or_else(|| "—".into())}</td>
                                            </tr>
                                        }).collect_view()}
                                    </tbody>
                                </table></div>
                            }.into_any()
                        }
                    }}
                </section>
            </div>
        </div>
    }
}

#[component]
pub fn ExamDayPage() -> impl IntoView {
    let ctx = use_ctx();
    let track = RwSignal::new("cse".to_string());
    let checked = RwSignal::new({
        let raw = local_get("kaya:exam-checklist").unwrap_or_else(|| "[]".into());
        serde_json::from_str::<Vec<String>>(&raw).unwrap_or_default()
    });
    let cse_items = [
        ("assignment", "Check the official school assignment, room and route with CSC. If ONSA is unavailable, contact your CSC regional/field office.", "CSC school-assignment guidance (2024)", false),
        ("id", "Prepare your original accepted ID. No ID, no examination. Check the full advisory’s accepted-ID list before your sitting.", "CSC Advisory No. 19, s. 2026", false),
        ("pen", "Bring black ballpoint pens and your original valid ID.", "CSC Region II, 30 July 2026 reminder", false),
        ("arrival", "The cited 2026 regional reminder says arrive before 6:30 AM; gates close at 7:45 AM (Asia/Manila). Confirm YOUR round’s instructions.", "CSC Region II — round-specific times", false),
        ("attire", "Historical CSC dress guidance: proper attire, preferably plain white top and transparent bag; no sleeveless tops, shorts, ripped jeans or slippers.", "Historical 2024 guidance — UNVERIFIED for next sitting", true),
        ("devices", "Do not bring calculators, phones, smartwatches, printed materials, or answering aids to your seat.", "CSC Advisory No. 19, s. 2026 — prohibited acts", false),
    ];
    let dict_items = [
        ("dict-invite", "Confirm your examination date, administering office, venue and reporting time in the official invitation.", "UNVERIFIED — confirm directly with DICT", true),
        ("dict-id", "Ask the administering DICT office which identification and registration documents to bring.", "UNVERIFIED — no current official exam-day ID list verified", true),
        ("dict-lab", "Confirm permitted languages/software, provided equipment, and device/storage policy. Do not assume you should bring a laptop.", "UNVERIFIED — confirm with DICT/ILCDB", true),
    ];

    let toggle = move |id: &'static str| {
        checked.update(|list| {
            if let Some(p) = list.iter().position(|x| x == id) { list.remove(p); }
            else { list.push(id.to_string()); }
            if let Ok(s) = serde_json::to_string(list) { local_set("kaya:exam-checklist", &s); }
        });
    };

    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-13"
                kicker="EXAM DAY"
                title=ctx.tr("Exam-day checklist")
                lead=ctx.tr("Locally persisted, printable checklist with official citations and clear unverified labels.")
                watermark="CHK"
            />
            <section class="feature-card px-steady">
                <div class="row no-print">
                    <button type="button" class="btn btn--small" aria-pressed=move || if track.get() == "cse" { "true" } else { "false" } on:click=move |_| track.set("cse".into())>{move || ctx.tr("CSE checklist")}</button>
                    <button type="button" class="btn btn--small" aria-pressed=move || if track.get() == "dict" { "true" } else { "false" } on:click=move |_| track.set("dict".into())>{move || ctx.tr("DICT checklist")}</button>
                    <button type="button" class="btn btn--primary btn--small" on:click=move |_| { if let Some(w) = web_sys::window() { let _ = w.print(); } }>{move || ctx.tr("Print checklist")}</button>
                </div>
                <ul class="checklist">
                    {move || {
                        let list: Vec<_> = if track.get() == "cse" { cse_items.to_vec() } else { dict_items.to_vec() };
                        list.into_iter().map(|(id, text, lbl, unv)| view! {
                            <li>
                                <label>
                                    <input type="checkbox" prop:checked=move || checked.get().iter().any(|x| x == id) on:change=move |_| toggle(id) />
                                    <span>{text}</span>
                                </label>
                                <p class=if unv { "note small" } else { "small muted" }>{lbl}</p>
                            </li>
                        }).collect_view()
                    }}
                </ul>
            </section>
        </div>
    }
}

#[component]
pub fn SourcesPage() -> impl IntoView {
    let ctx = use_ctx();
    let sd = sources_data();
    view! {
        <div class="page">
            <ParallaxHero
                form_code="SOURCES"
                kicker="VERIFICATION LEDGER"
                title=ctx.tr("Sources and verification")
                lead=format!("All exam structure facts were checked against the sources below (last verified {}).", sd.last_verified)
                watermark="SRC"
            />
            <div class="stack px-steady">
                {sd.sources.iter().map(|s| view! {
                    <article class="feature-card" id=s.id.clone()>
                        <div class="row" style="justify-content:space-between">
                            <span class="tag">{s.kind.clone()}</span>
                            <span class="small muted">{format!("Doc: {} · Checked: {}", s.document_date, s.last_checked)}</span>
                        </div>
                        <h2 style="margin-top:0.5rem"><a href=s.url.clone() target="_blank" rel="noreferrer">{s.title.clone()}" ↗"</a></h2>
                        <p class="small">{s.publisher.clone()}</p>
                        <p class="small muted">{s.note.clone()}</p>
                    </article>
                }).collect_view()}
            </div>
        </div>
    }
}

#[component]
pub fn AboutPage() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <div class="page">
            <ParallaxHero
                form_code="ABOUT"
                kicker="INDEPENDENT REVIEWER"
                title=ctx.tr("About Kaya Mo ’To")
                lead=ctx.tr("An independent, free study desk for the Philippine Civil Service Examination (Professional & Subprofessional) and the DICT ICT Proficiency Examination — rebuilt in Rust and Leptos.")
                watermark="KM"
            />
            <section class="feature-card px-steady">
                <h2>"Architecture & principles"</h2>
                <ul>
                    <li>"Built with Rust + Leptos (WebAssembly CSR) and Vercel’s official Rust serverless runtime for live news, daily cron/keep-alive, daily question verification, Judge0 code runner, and auth gating."</li>
                    <li>"All 283 practice questions, 15 lessons, 16 hands-on briefs and 40 Taglish glossary entries are original study materials, never leaked exam items."</li>
                    <li>"Bold multi-layer parallax adds depth to heroes and backgrounds while keeping every reading surface, question, choice, timer, and IDE strictly steady."</li>
                    <li>"Not affiliated with or endorsed by CSC or DICT. Always verify current exam schedules and rules with official announcements."</li>
                </ul>
            </section>
        </div>
    }
}

#[component]
pub fn OfflinePage() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <div class="page">
            <section class="feature-card px-steady">
                <h1>{move || ctx.tr("You are offline")}</h1>
                <p>{move || ctx.tr("Previously visited public lessons, glossary, and print sheets stay available offline. Live news, sign-in, study rooms, and Judge0 code runs need an internet connection.")}</p>
                <A href="/" attr:class="btn btn--primary">{move || ctx.tr("Back to study desk")}</A>
            </section>
        </div>
    }
}
