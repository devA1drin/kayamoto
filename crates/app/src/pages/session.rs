use crate::components::protected::Protected;
use crate::components::tutor::Tutor;
use crate::state::use_ctx;
use crate::supabase;
use kayamoto_shared::content::{get_subject, wrong_note};
use kayamoto_shared::generators::resolve_question;
use kayamoto_shared::quiz::score_session;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_params_map;
use serde_json::json;

#[component]
fn RoomSubmitCard(room_code: String, attempt_id: String, correct: usize, total: usize) -> impl IntoView {
    let ctx = use_ctx();
    let status = RwSignal::new("Sending your result to the room…".to_string());

    let rc = room_code.clone();
    let aid = attempt_id.clone();
    Effect::new(move |_| {
        let Some(u) = ctx.user.get_untracked() else { return };
        let rc2 = rc.clone();
        let aid2 = aid.clone();
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::rpc(
                "submit_study_room",
                json!({"p_code": rc2, "p_attempt_id": aid2, "p_correct": correct, "p_total": total}),
                Some(&u.access_token),
            ).await {
                Ok(_) => status.set("Your result was sent to the room.".into()),
                Err(e) if e.to_lowercase().contains("already") => status.set("Your result is already in the room.".into()),
                Err(_) => status.set("The study-room service is not reachable right now. Please try again.".into()),
            }
        });
    });

    view! {
        <section class="feature-card no-print px-steady" aria-live="polite" style="margin-bottom:var(--space-4)">
            <p class="control">{move || ctx.tr("Study room")}" "{room_code.clone()}</p>
            <p>{move || ctx.tr(&status.get())}</p>
            <A href=format!("/rooms/{room_code}") attr:class="btn btn--small">{move || ctx.tr("Open the room result")}</A>
        </section>
    }
}

#[component]
pub fn SessionPage() -> impl IntoView {
    let ctx = use_ctx();
    let params = use_params_map();
    let confirm_submit = RwSignal::new(false);
    let now_tick = RwSignal::new(js_sys::Date::now());
    let tutor_mood = RwSignal::new("idle".to_string());
    let tutor_phase = RwSignal::new("rest".to_string());
    let tutor_line = RwSignal::new("Take your time. Read the stem carefully before picking a choice.".to_string());
    let tutor_key = RwSignal::new(0u32);

    // 1-second timer tick for timed sessions
    Effect::new(move |_| {
        let handle = gloo_timers::callback::Interval::new(1000, move || {
            now_tick.set(js_sys::Date::now());
        });
        let iv_sv = StoredValue::new_local(handle);
        on_cleanup(move || iv_sv.dispose());
    });

    view! {
        <Protected>
            <div class="page px-steady">
                {move || {
                    let sid = params.read().get("id").unwrap_or_default();
                    let st = ctx.store.get();
                    let Some(sess) = st.sessions.iter().find(|s| s.id == sid).cloned() else {
                        return view! {
                            <section class="feature-card">
                                <h1>{ctx.tr("Session not found")}</h1>
                                <A href="/practice" attr:class="btn btn--primary">{ctx.tr("Start a practice set")}</A>
                            </section>
                        }.into_any();
                    };

                    if sess.submitted_at.is_some() {
                        let sc = score_session(&sess);
                        return view! {
                            <div class="stack">
                                {sess.room.clone().map(|rc| view! {
                                    <RoomSubmitCard room_code=rc attempt_id=sess.id.clone() correct=sc.correct total=sc.total />
                                })}
                                <section class="feature-card">
                                    <p class="control">{sess.label.clone()}</p>
                                    <h1>{format!("{} / {} ({}%)", sc.correct, sc.total, sc.pct)}</h1>
                                    <div class="row" style="margin-top:0.75rem">
                                        <A href="/drill" attr:class="btn btn--primary">{ctx.tr("Drill my weak topics")}</A>
                                        <A href="/review" attr:class="btn">{ctx.tr("Review")}</A>
                                        <A href="/analytics" attr:class="btn btn--quiet">{ctx.tr("Analytics")}</A>
                                    </div>
                                </section>
                                <section class="feature-card">
                                    <h2>{ctx.tr("By subject")}</h2>
                                    <div class="table-wrap">
                                        <table class="data-table">
                                            <thead><tr><th>"Subject"</th><th class="num">"Score"</th></tr></thead>
                                            <tbody>
                                                {sc.by_subject.into_iter().map(|(sub, c, t)| view! {
                                                    <tr>
                                                        <td>{get_subject(&sub).map(|s| s.title.clone()).unwrap_or(sub)}</td>
                                                        <td class="num">{format!("{c} / {t} ({}%)", (100 * c) / t.max(1))}</td>
                                                    </tr>
                                                }).collect_view()}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                                <section class="feature-card">
                                    <h2>{ctx.tr("Answer review")}</h2>
                                    <ol class="mistake-list">
                                        {sess.question_ids.iter().enumerate().filter_map(|(i, qid)| {
                                            let q = resolve_question(qid)?;
                                            let chosen = sess.answers.get(i).copied().flatten();
                                            let ok = chosen == Some(q.answer);
                                            let why = chosen.and_then(|c| if c != q.answer { wrong_note(&q, c) } else { None });
                                            Some(view! {
                                                <li class="mistake-item sheet-block">
                                                    <p class="control">
                                                        {get_subject(&q.subject).map(|s| s.short.clone()).unwrap_or(q.subject.clone())}
                                                        " · "
                                                        <span class=if ok { "tag tag--good" } else { "tag tag--bad" }>
                                                            {if ok { "Correct" } else if chosen.is_none() { "Blank" } else { "Missed" }}
                                                        </span>
                                                    </p>
                                                    <p><strong>{q.prompt.clone()}</strong></p>
                                                    {chosen.and_then(|c| q.choices.get(c)).map(|txt| view! {
                                                        <p class="small">"Your answer: "{txt.clone()}</p>
                                                    })}
                                                    <p class="small"><strong>"Correct answer: "</strong>{q.choices.get(q.answer).cloned().unwrap_or_default()}</p>
                                                    {why.map(|w| view! { <p class="small muted"><strong>"Why your choice was wrong: "</strong>{w}</p> })}
                                                    <p class="small muted">{q.explanation.clone()}</p>
                                                </li>
                                            })
                                        }).collect_view()}
                                    </ol>
                                </section>
                            </div>
                        }.into_any();
                    }

                    // Active session runner (steady reading surface!)
                    let cur_idx = sess.current.min(sess.question_ids.len().saturating_sub(1));
                    let qid = sess.question_ids[cur_idx].clone();
                    let Some(q) = resolve_question(&qid) else {
                        return view! { <p>"Question missing."</p> }.into_any();
                    };
                    let order = sess.order.get(cur_idx).cloned().unwrap_or_else(|| (0..q.choices.len()).collect());
                    let chosen = sess.answers.get(cur_idx).copied().flatten();
                    let is_study = sess.mode.as_deref() == Some("study");
                    let is_checked = is_study && sess.checked.as_ref().and_then(|v| v.get(cur_idx)).copied().unwrap_or(false);
                    let is_flagged = sess.flagged.get(cur_idx).copied().unwrap_or(false);
                    let is_bookmarked = st.bookmarks.contains(&qid);
                    let total = sess.question_ids.len();
                    let accent: &'static str = match sess.track.as_str() {
                        "cse-sub" => "#a23d1f",
                        "dict" => "#1c6b55",
                        _ => "#223f78",
                    };

                    let sid_pick = sid.clone();
                    let sid_chk = sid.clone();
                    let sid_flg = sid.clone();
                    let sid_prev = sid.clone();
                    let sid_next = sid.clone();
                    let sid_sub = sid.clone();
                    let qid_bm = qid.clone();
                    let q_ans = q.answer;
                    let q_exp = q.explanation.clone();

                    let remaining_str = move || {
                        sess.time_limit_sec.map(|lim| {
                            let elapsed = ((now_tick.get() - sess.started_at) / 1000.0).max(0.0) as u64;
                            let rem = lim.saturating_sub(elapsed);
                            format!("{}:{:02}", rem / 60, rem % 60)
                        })
                    };

                    view! {
                        <div class="runner-grid px-steady">
                            <div class="stack">
                                <section class="feature-card px-steady">
                                    <div class="row" style="justify-content:space-between;align-items:center">
                                        <span class="control">{sess.label.clone()}" · "{format!("Item {} of {total}", cur_idx + 1)}</span>
                                        {move || remaining_str().map(|t| view! {
                                            <span class="tag num" aria-label="Time remaining">"⏱ "{t}</span>
                                        })}
                                    </div>
                                    <p class="small muted" style="margin-top:4px">
                                        {get_subject(&q.subject).map(|s| s.title.clone()).unwrap_or(q.subject.clone())}
                                        " · "{q.skill.clone()}
                                    </p>
                                    {q.passage.clone().map(|p| view! {
                                        <blockquote class="note" style="white-space:pre-wrap">{p}</blockquote>
                                    })}
                                    {q.code.clone().map(|c| view! {
                                        <pre class="ide-output">{c}</pre>
                                    })}
                                    <h2 style="margin-top:0.75rem">{q.prompt.clone()}</h2>

                                    <ul class="choice-list" role="radiogroup" aria-label="Answer choices">
                                        {order.iter().enumerate().map(|(disp_i, &orig_i)| {
                                            let letter = (b'A' + (disp_i as u8)) as char;
                                            let text = q.choices.get(orig_i).cloned().unwrap_or_default();
                                            let selected = chosen == Some(orig_i);
                                            let cls = if is_checked {
                                                if orig_i == q.answer { "choice-btn choice-correct" }
                                                else if selected { "choice-btn choice-wrong" }
                                                else { "choice-btn" }
                                            } else { "choice-btn" };
                                            let sp = sid_pick.clone();
                                            view! {
                                                <li>
                                                    <button
                                                        type="button"
                                                        class=cls
                                                        disabled=is_checked
                                                        aria-pressed=if selected { "true" } else { "false" }
                                                        on:click=move |_| {
                                                            let id2 = sp.clone();
                                                            ctx.update_store(|s| {
                                                                if let Some(se) = s.sessions.iter_mut().find(|x| x.id == id2) {
                                                                    if cur_idx < se.answers.len() { se.answers[cur_idx] = Some(orig_i); }
                                                                }
                                                            });
                                                        }
                                                    >
                                                        <span class="choice-letter" aria-hidden="true">{letter.to_string()}</span>
                                                        <span>{text}</span>
                                                    </button>
                                                </li>
                                            }
                                        }).collect_view()}
                                    </ul>

                                    {is_checked.then(|| {
                                        let ok = chosen == Some(q.answer);
                                        let why = chosen.and_then(|c| if c != q.answer { wrong_note(&q, c) } else { None });
                                        view! {
                                            <div class="note" aria-live="polite" style="margin:0.75rem 0">
                                                <p><strong>{if ok { "Correct!" } else { "Not quite." }}</strong>" "{q.explanation.clone()}</p>
                                                {why.map(|w| view! { <p class="small muted">{w}</p> })}
                                            </div>
                                        }
                                    })}

                                    <div class="row" style="margin-top:1rem;flex-wrap:wrap;gap:8px">
                                        {is_study.then(|| {
                                            let sc = sid_chk.clone();
                                            let exp = q_exp.clone();
                                            view! {
                                                <button type="button" class="btn btn--primary" disabled=is_checked || chosen.is_none()
                                                    on:click=move |_| {
                                                        let id2 = sc.clone();
                                                        let ok = chosen == Some(q_ans);
                                                        ctx.update_store(|s| {
                                                            if let Some(se) = s.sessions.iter_mut().find(|x| x.id == id2) {
                                                                if let Some(ref mut ch) = se.checked {
                                                                    if cur_idx < ch.len() { ch[cur_idx] = true; }
                                                                }
                                                            }
                                                        });
                                                        tutor_mood.set(if ok { "correct".into() } else { "wrong".into() });
                                                        tutor_phase.set("explain".into());
                                                        tutor_line.set(format!("{} {}", if ok { "Correct!" } else { "Review this:" }, exp));
                                                        tutor_key.update(|k| *k += 1);
                                                    }>
                                                    {ctx.tr("Check")}
                                                </button>
                                            }
                                        })}
                                        <button type="button" class="btn" disabled=cur_idx == 0 on:click=move |_| {
                                            let id2 = sid_prev.clone();
                                            ctx.update_store(|s| {
                                                if let Some(se) = s.sessions.iter_mut().find(|x| x.id == id2) {
                                                    se.current = se.current.saturating_sub(1);
                                                }
                                            });
                                        }>{ctx.tr("Previous")}</button>
                                        <button type="button" class="btn" disabled=cur_idx + 1 >= total on:click=move |_| {
                                            let id2 = sid_next.clone();
                                            ctx.update_store(|s| {
                                                if let Some(se) = s.sessions.iter_mut().find(|x| x.id == id2) {
                                                    if se.current + 1 < se.question_ids.len() { se.current += 1; }
                                                }
                                            });
                                        }>{ctx.tr("Next")}</button>
                                        <button type="button" class="btn btn--quiet" on:click=move |_| {
                                            let id2 = sid_flg.clone();
                                            ctx.update_store(|s| {
                                                if let Some(se) = s.sessions.iter_mut().find(|x| x.id == id2) {
                                                    if cur_idx < se.flagged.len() { se.flagged[cur_idx] = !se.flagged[cur_idx]; }
                                                }
                                            });
                                        }>{if is_flagged { ctx.tr("Unflag") } else { ctx.tr("Flag for later") }}</button>
                                        <button type="button" class="btn btn--quiet" on:click=move |_| {
                                            let bq = qid_bm.clone();
                                            ctx.update_store(|s| {
                                                if let Some(p) = s.bookmarks.iter().position(|x| x == &bq) { s.bookmarks.remove(p); }
                                                else { s.bookmarks.push(bq); }
                                            });
                                        }>{if is_bookmarked { ctx.tr("Bookmarked") } else { ctx.tr("Bookmark") }}</button>
                                        <button type="button" class="btn btn--primary" on:click=move |_| confirm_submit.set(true)>
                                            {ctx.tr("Submit")}
                                        </button>
                                    </div>

                                    {let unanswered = sess.answers.iter().filter(|a| a.is_none()).count(); move || confirm_submit.get().then(|| {
                                        let id_sub = sid_sub.clone();
                                        view! {
                                            <div class="note" role="alert" style="margin-top:1rem">
                                                <p><strong>{ctx.tr("Submit this set?")}</strong>" "{format!("{unanswered} unanswered item(s).")}</p>
                                                <div class="row" style="margin-top:8px">
                                                    <button type="button" class="btn btn--quiet btn--small" on:click=move |_| confirm_submit.set(false)>{ctx.tr("Keep working")}</button>
                                                    <button type="button" class="btn btn--primary btn--small" on:click=move |_| {
                                                        let id2 = id_sub.clone();
                                                        ctx.update_store(|s| {
                                                            if let Some(se) = s.sessions.iter_mut().find(|x| x.id == id2) {
                                                                se.submitted_at = Some(js_sys::Date::now());
                                                            }
                                                        });
                                                        confirm_submit.set(false);
                                                    }>{ctx.tr("Confirm submit")}</button>
                                                </div>
                                            </div>
                                        }
                                    })}
                                </section>
                            </div>

                            <div class="stack">
                                {is_study.then(|| view! {
                                    <Tutor
                                        mood=tutor_mood.into()
                                        phase=tutor_phase.into()
                                        line=tutor_line.into()
                                        accent=accent
                                        event_key=tutor_key.into()
                                    />
                                })}
                                <section class="feature-card px-steady">
                                    <p class="control">{ctx.tr("Answer sheet")}</p>
                                    <div class="sheet-grid" style="margin-top:8px">
                                        {(0..total).map(|idx| {
                                            let mut cls = String::from("sheet-cell");
                                            if idx == cur_idx { cls.push_str(" is-current"); }
                                            if sess.answers.get(idx).copied().flatten().is_some() { cls.push_str(" is-answered"); }
                                            if sess.flagged.get(idx).copied().unwrap_or(false) { cls.push_str(" is-flagged"); }
                                            let id_go = sid.clone();
                                            view! {
                                                <button type="button" class=cls on:click=move |_| {
                                                    let id2 = id_go.clone();
                                                    ctx.update_store(|s| {
                                                        if let Some(se) = s.sessions.iter_mut().find(|x| x.id == id2) { se.current = idx; }
                                                    });
                                                }>{idx + 1}</button>
                                            }
                                        }).collect_view()}
                                    </div>
                                </section>
                            </div>
                        </div>
                    }.into_any()
                }}
            </div>
        </Protected>
    }
}
