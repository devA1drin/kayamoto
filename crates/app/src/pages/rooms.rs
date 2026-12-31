use crate::components::parallax_hero::ParallaxHero;
use crate::components::protected::Protected;
use crate::state::use_ctx;
use crate::supabase;
use kayamoto_shared::auth_paths::{is_valid_room_code, normalize_room_code, room_error};
use kayamoto_shared::content::get_track;
use kayamoto_shared::generators::resolve_question;
use kayamoto_shared::quiz::{create_session, select_questions};
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::{use_navigate, use_params_map};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashSet;

#[derive(Debug, Clone, Deserialize)]
struct RoomMember { name: String, is_host: bool, is_me: bool, submitted: bool }
#[derive(Debug, Clone, Deserialize)]
struct RoomMine { correct: Option<usize>, total: Option<usize>, submitted: bool }
#[derive(Debug, Clone, Deserialize)]
struct RoomCombined { members: usize, submitted: usize, correct: usize, total: usize, average_pct: f64 }
#[derive(Debug, Clone, Deserialize)]
struct RoomData {
    code: String, title: String, track: String, question_ids: Vec<String>,
    seed: u32, duration_sec: u64, status: String, ends_at: Option<String>,
    is_host: bool, members: Vec<RoomMember>, mine: Option<RoomMine>, combined: Option<RoomCombined>,
}

#[component]
pub fn RoomsHomePage() -> impl IntoView {
    let ctx = use_ctx();
    let code = RwSignal::new(String::new());
    let title = RwSignal::new(String::new());
    let track = RwSignal::new("cse-pro".to_string());
    let count = RwSignal::new(20usize);
    let minutes = RwSignal::new(20u64);
    let msg = RwSignal::new(String::new());
    let busy = RwSignal::new(false);
    let my_rooms = RwSignal::new(Vec::<Value>::new());

    Effect::new(move |_| {
        let Some(u) = ctx.user.get() else { return };
        wasm_bindgen_futures::spawn_local(async move {
            if let Ok(Value::Array(arr)) = supabase::rest_get("study_rooms?select=code,title,status,track&order=created_at.desc&limit=10", Some(&u.access_token)).await {
                my_rooms.set(arr);
            }
        });
    });

    let on_join = move |ev: web_sys::SubmitEvent| {
        ev.prevent_default();
        let c = normalize_room_code(&code.get_untracked());
        if !is_valid_room_code(&c) { msg.set("Enter a 6-character room code.".into()); return; }
        let Some(u) = ctx.user.get_untracked() else { return };
        busy.set(true); msg.set(String::new());
        let nav = use_navigate();
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rpc("join_study_room", json!({"p_code": c}), Some(&u.access_token)).await {
                Ok(_) => nav(&format!("/rooms/{c}"), Default::default()),
                Err(e) => msg.set(room_error(&e).into()),
            }
            busy.set(false);
        });
    };

    let on_create = move |ev: web_sys::SubmitEvent| {
        ev.prevent_default();
        let t = title.get_untracked().trim().to_string();
        if t.len() < 3 || t.len() > 40 { msg.set("Title must be 3–40 characters.".into()); return; }
        let Some(u) = ctx.user.get_untracked() else { return };
        let tr = track.get_untracked();
        let seed = ((js_sys::Date::now() as u64) & 0x7fffffff) as u32;
        let ids = select_questions(&tr, &[], count.get_untracked(), seed, true);
        let dur = minutes.get_untracked().clamp(5, 180) * 60;
        busy.set(true); msg.set(String::new());
        let nav = use_navigate();
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rpc("create_study_room", json!({
                "p_title": t, "p_track": tr, "p_question_ids": ids, "p_seed": seed, "p_duration_sec": dur
            }), Some(&u.access_token)).await {
                Ok(v) => {
                    if let Some(rc) = v.get("code").and_then(|x| x.as_str()) {
                        nav(&format!("/rooms/{rc}"), Default::default());
                    }
                }
                Err(e) => msg.set(room_error(&e).into()),
            }
            busy.set(false);
        });
    };

    view! {
        <Protected>
            <div class="page">
                <ParallaxHero
                    form_code="FORM CC-17"
                    kicker="STUDY ROOMS"
                    title=ctx.tr("Study-group mock rooms")
                    lead=ctx.tr("Take the same timed set together. Share the join code; the host starts the clock for everyone. Only a combined group result is shown, and only after every member submits.")
                    watermark="GRP"
                />
                <div class="feature-grid">
                    <form class="feature-card room-form px-steady" on:submit=on_join>
                        <h2>{move || ctx.tr("Join a room")}</h2>
                        <label>
                            {move || ctx.tr("Room code")}
                            <input class="room-code-input" maxlength="6" placeholder="ABC234" required=true
                                prop:value=move || code.get()
                                on:input=move |e| code.set(normalize_room_code(&event_target_value(&e))) />
                        </label>
                        <button type="submit" class="btn btn--primary" disabled=move || busy.get()>{move || ctx.tr("Join room")}</button>
                    </form>

                    <form class="feature-card room-form px-steady" on:submit=on_create>
                        <h2>{move || ctx.tr("Open a room")}</h2>
                        <label>
                            {move || ctx.tr("Room title")}
                            <input minlength="3" maxlength="40" required=true placeholder="e.g. Saturday review group"
                                prop:value=move || title.get()
                                on:input=move |e| title.set(event_target_value(&e)) />
                        </label>
                        <label>
                            {move || ctx.tr("Exam")}
                            <select on:change=move |e| track.set(event_target_value(&e))>
                                <option value="cse-pro">"CSE Professional"</option>
                                <option value="cse-sub">"CSE Subprofessional"</option>
                                <option value="dict">"DICT ICT Proficiency"</option>
                            </select>
                        </label>
                        <div class="feature-grid">
                            <label>
                                {move || ctx.tr("Items")}
                                <select on:change=move |e| count.set(event_target_value(&e).parse().unwrap_or(20))>
                                    <option value="10">"10"</option>
                                    <option value="20" selected=true>"20"</option>
                                    <option value="30">"30"</option>
                                    <option value="50">"50"</option>
                                </select>
                            </label>
                            <label>
                                {move || ctx.tr("Minutes")}
                                <input type="number" min="5" max="180" prop:value=move || minutes.get().to_string()
                                    on:input=move |e| minutes.set(event_target_value(&e).parse().unwrap_or(20)) />
                            </label>
                        </div>
                        <button type="submit" class="btn btn--primary" disabled=move || busy.get()>{move || ctx.tr("Open room")}</button>
                    </form>
                </div>
                {move || (!msg.get().is_empty()).then(|| view! { <p class="note" role="status">{msg.get()}</p> })}
                <section class="feature-card px-steady">
                    <h2>{move || ctx.tr("My rooms")}</h2>
                    {move || {
                        let list = my_rooms.get();
                        if list.is_empty() {
                            view! { <p class="small muted">{ctx.tr("You have not joined any rooms yet.")}</p> }.into_any()
                        } else {
                            view! {
                                <ul class="room-list">
                                    {list.into_iter().map(|r| {
                                        let rc = r.get("code").and_then(|x| x.as_str()).unwrap_or("").to_string();
                                        let t = r.get("title").and_then(|x| x.as_str()).unwrap_or("").to_string();
                                        let st = r.get("status").and_then(|x| x.as_str()).unwrap_or("").to_string();
                                        view! {
                                            <li>
                                                <A href=format!("/rooms/{rc}")><strong>{t}</strong></A>
                                                <span class="room-code">{rc}</span>
                                                <span class="tag">{st}</span>
                                            </li>
                                        }
                                    }).collect_view()}
                                </ul>
                            }.into_any()
                        }
                    }}
                </section>
            </div>
        </Protected>
    }
}

#[component]
pub fn RoomDetailPage() -> impl IntoView {
    let ctx = use_ctx();
    let params = use_params_map();
    let room = RwSignal::new(None::<RoomData>);
    let msg = RwSignal::new(String::new());
    let busy = RwSignal::new(false);
    let now_ms = RwSignal::new(js_sys::Date::now());

    let fetch_room = move || {
        let code = normalize_room_code(&params.read_untracked().get("code").unwrap_or_default());
        let Some(u) = ctx.user.get_untracked() else { return };
        if !is_valid_room_code(&code) { return; }
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rpc("get_study_room", json!({"p_code": code}), Some(&u.access_token)).await {
                Ok(v) => {
                    if let Ok(rd) = serde_json::from_value::<RoomData>(v) { room.set(Some(rd)); }
                }
                Err(e) => msg.set(room_error(&e).into()),
            }
        });
    };

    Effect::new(move |_| {
        if ctx.user.get().is_none() { return; }
        fetch_room();
        let poll = gloo_timers::callback::Interval::new(8000, move || fetch_room());
        let tick = gloo_timers::callback::Interval::new(1000, move || now_ms.set(js_sys::Date::now()));
        let iv_sv = StoredValue::new_local((poll, tick));
        on_cleanup(move || iv_sv.dispose());
    });

    let call_rpc = move |name: &'static str, leave_after: bool| {
        let code = normalize_room_code(&params.read_untracked().get("code").unwrap_or_default());
        let Some(u) = ctx.user.get_untracked() else { return };
        let nav = use_navigate();
        busy.set(true);
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rpc(name, json!({"p_code": code}), Some(&u.access_token)).await {
                Ok(_) => {
                    if leave_after { nav("/rooms", Default::default()); }
                    else { fetch_room(); }
                }
                Err(e) => msg.set(room_error(&e).into()),
            }
            busy.set(false);
        });
    };

    view! {
        <Protected>
            <div class="page px-steady">
                {move || {
                    let Some(r) = room.get() else {
                        return view! {
                            <section class="feature-card">
                                <p role="status">{if msg.get().is_empty() { ctx.tr("Loading room…") } else { msg.get() }}</p>
                                <A href="/rooms" attr:class="btn btn--quiet">{ctx.tr("Back to study rooms")}</A>
                            </section>
                        }.into_any();
                    };
                    let rem_sec = r.ends_at.as_deref().map(|iso| {
                        let end = js_sys::Date::parse(iso);
                        ((end - now_ms.get()) / 1000.0).max(0.0) as u64
                    });
                    let local_sess = ctx.store.get().sessions.iter().find(|s| s.room.as_deref() == Some(&r.code)).cloned();
                    let r_take = r.clone();
                    let loc_take = local_sess.clone();
                    let nav_take = use_navigate();

                    view! {
                        <div class="stack">
                            <div class="sheet-head">
                                <p class="control">{ctx.tr("Study room")}" · "{get_track(&r.track).map(|t| t.name.clone()).unwrap_or(r.track.clone())}</p>
                                <h1>{r.title.clone()}" "<span class="room-code">{r.code.clone()}</span></h1>
                                <p class="small">{format!("{} · {} items · {} min", r.status, r.question_ids.len(), r.duration_sec / 60)}</p>
                            </div>

                            {(r.status == "open").then(|| view! {
                                <section class="feature-card">
                                    <p>{ctx.tr("Share this code with your group. Everyone must join before the host starts; late joiners cannot enter a started room.")}</p>
                                    <div class="row">
                                        {r.is_host.then(|| view! {
                                            <button type="button" class="btn btn--primary" disabled=move || busy.get()
                                                on:click=move |_| call_rpc("start_study_room", false)>
                                                {ctx.tr("Start the timer for everyone")}
                                            </button>
                                        })}
                                        <button type="button" class="btn btn--quiet" disabled=move || busy.get()
                                            on:click=move |_| call_rpc("leave_study_room", true)>
                                            {if r.is_host { ctx.tr("Cancel this room") } else { ctx.tr("Leave room") }}
                                        </button>
                                    </div>
                                </section>
                            })}

                            {(r.status == "running").then(|| {
                                let rem = rem_sec.unwrap_or(0);
                                let submitted = r.mine.as_ref().map(|m| m.submitted).unwrap_or(false);
                                view! {
                                    <section class="feature-card" aria-live="polite">
                                        <h2>{ctx.tr("Time left")}" : "<span class="num">{format!("{}:{:02}", rem / 60, rem % 60)}</span></h2>
                                        {if submitted {
                                            view! { <p>{if r.combined.is_some() { ctx.tr("Everyone has submitted. The group result is below.") } else { ctx.tr("You have submitted. Waiting for the others.") }}</p> }.into_any()
                                        } else if rem > 0 {
                                            view! {
                                                <button type="button" class="btn btn--primary" on:click=move |_| {
                                                    if let Some(ref ls) = loc_take {
                                                        nav_take(&format!("/session/{}", ls.id), Default::default());
                                                        return;
                                                    }
                                                    let ids: Vec<String> = r_take.question_ids.iter().filter(|id| resolve_question(id).is_some()).cloned().collect();
                                                    let subs: Vec<String> = ids.iter().filter_map(|id| resolve_question(id).map(|q| q.subject)).collect::<HashSet<_>>().into_iter().collect();
                                                    let now = js_sys::Date::now();
                                                    let sid = format!("rm-{:x}", now as u64);
                                                    let sess = create_session(sid.clone(), format!("Room {} · {}", r_take.code, r_take.title), r_take.track.clone(), subs, ids, r_take.seed, now, Some(rem.max(30)), None, Some(r_take.code.clone()), false);
                                                    ctx.update_store(|st| st.sessions.insert(0, sess));
                                                    nav_take(&format!("/session/{sid}"), Default::default());
                                                }>{if local_sess.is_some() { ctx.tr("Continue the room mock") } else { ctx.tr("Take the room mock") }}</button>
                                            }.into_any()
                                        } else {
                                            view! { <p>{ctx.tr("Time is up for this room.")}</p> }.into_any()
                                        }}
                                    </section>
                                }
                            })}

                            <section class="feature-card">
                                <h2>{format!("{} ({})", ctx.tr("Members"), r.members.len())}</h2>
                                <ul class="room-list">
                                    {r.members.iter().map(|m| view! {
                                        <li>
                                            <span>{m.name.clone()}{if m.is_host { " ★" } else { "" }}{if m.is_me { " (you)" } else { "" }}</span>
                                            {(r.status != "open").then(|| view! {
                                                <span class=if m.submitted { "tag tag--good" } else { "tag" }>
                                                    {if m.submitted { "Submitted" } else { "Not yet submitted" }}
                                                </span>
                                            })}
                                        </li>
                                    }).collect_view()}
                                </ul>
                            </section>

                            <section class="feature-card" aria-live="polite">
                                <h2>{ctx.tr("Group result")}</h2>
                                {match r.combined {
                                    Some(c) => view! {
                                        <p class="analytics-big">{format!("{:.1}%", c.average_pct)}</p>
                                        <p>{format!("{} / {} items correct across the group · {} of {} members submitted", c.correct, c.total, c.submitted, c.members)}</p>
                                        {r.mine.as_ref().filter(|m| m.submitted).map(|m| view! {
                                            <p class="small">{format!("Your own result: {} / {}", m.correct.unwrap_or(0), m.total.unwrap_or(0))}</p>
                                        })}
                                        <p class="small muted">{ctx.tr("Self-reported practice results. Individual scores are never shown to other members.")}</p>
                                    }.into_any(),
                                    None => view! {
                                        <p class="muted">{ctx.tr("The combined result appears only after every member submits.")}</p>
                                        {(r.is_host && r.status == "running" && rem_sec == Some(0)).then(|| view! {
                                            <button type="button" class="btn" disabled=move || busy.get()
                                                on:click=move |_| call_rpc("close_study_room", false)>
                                                {ctx.tr("Close the room and show results for those who submitted")}
                                            </button>
                                        })}
                                    }.into_any()
                                }}
                            </section>
                            <A href="/rooms" attr:class="btn btn--quiet">{ctx.tr("Back to study rooms")}</A>
                        </div>
                    }.into_any()
                }}
            </div>
        </Protected>
    }
}
