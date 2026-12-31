use crate::components::code_ide::HandsOnIde;
use crate::components::parallax_hero::ParallaxHero;
use crate::state::use_ctx;
use kayamoto_shared::content::{get_subject, handson_data, handson_solutions, questions, spec_no, subjects};
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_params_map;

#[component]
pub fn BankPage() -> impl IntoView {
    let ctx = use_ctx();
    let sub_filter = RwSignal::new("all".to_string());
    let query = RwSignal::new(String::new());

    let filtered = move || {
        let sf = sub_filter.get();
        let q = query.get().to_lowercase();
        questions().iter().filter(|item| {
            (sf == "all" || item.subject == sf)
                && (q.is_empty() || item.prompt.to_lowercase().contains(&q) || item.skill.to_lowercase().contains(&q))
        }).take(60).collect::<Vec<_>>()
    };

    view! {
        <div class="page">
            <ParallaxHero
                form_code="FORM CC-07"
                kicker="QUESTION BANK"
                title=ctx.tr("Question bank")
                lead=ctx.tr("Preview original practice items across all 15 subjects. Answers and explanations stay hidden here — sign in and start a set to check your work.")
                watermark="283"
            />
            <section class="feature-card px-steady" style="margin-bottom:var(--space-4)">
                <div class="feature-grid">
                    <label>
                        {move || ctx.tr("Subject")}
                        <select on:change=move |e| sub_filter.set(event_target_value(&e))>
                            <option value="all">"All subjects (283)"</option>
                            {subjects().iter().map(|s| view! {
                                <option value=s.id.clone()>{s.title.clone()}</option>
                            }).collect_view()}
                        </select>
                    </label>
                    <label>
                        {move || ctx.tr("Search")}
                        <input placeholder="Filter by keyword…" prop:value=move || query.get()
                            on:input=move |e| query.set(event_target_value(&e)) />
                    </label>
                </div>
            </section>
            <div class="stack px-steady">
                {move || filtered().into_iter().map(|q| view! {
                    <article class="feature-card">
                        <p class="control">
                            {get_subject(&q.subject).map(|s| s.short.clone()).unwrap_or(q.subject.clone())}
                            " · "{q.skill.clone()}" · "{q.difficulty.clone()}
                        </p>
                        {q.passage.clone().map(|p| view! { <blockquote class="note">{p}</blockquote> })}
                        {q.code.clone().map(|c| view! { <pre class="ide-output">{c}</pre> })}
                        <p><strong>{q.prompt.clone()}</strong></p>
                        <ol type="A" class="small">
                            {q.choices.iter().map(|c| view! { <li>{c.clone()}</li> }).collect_view()}
                        </ol>
                    </article>
                }).collect_view()}
            </div>
        </div>
    }
}

#[component]
pub fn HandsOnIndexPage() -> impl IntoView {
    let ctx = use_ctx();
    let ho = handson_data();
    view! {
        <div class="page" data-track="dict">
            <ParallaxHero
                form_code="DICT STAGE 2"
                kicker="HANDS-ON CERTIFICATION"
                title=ctx.tr("DICT hands-on briefs")
                lead=ho.coverage_note.clone()
                watermark="IDE"
                track="dict"
            />
            <section class="feature-card px-steady" style="margin-bottom:var(--space-4)">
                <p class="small muted">{ho.language_note.clone()}</p>
            </section>
            <div class="stack px-steady">
                <section class="feature-card">
                    <h2>{move || ctx.tr("7 coverage areas")}</h2>
                    <div class="table-wrap">
                        <table class="data-table">
                            <thead><tr><th>"#"</th><th>"Area"</th><th>"Sub-skills"</th><th>"2023 FAQ"</th></tr></thead>
                            <tbody>
                                {ho.areas.iter().map(|a| view! {
                                    <tr>
                                        <td class="num">{a.no}</td>
                                        <td><strong>{a.title.clone()}</strong></td>
                                        <td class="small">{a.sub_skills.join(", ")}</td>
                                        <td><span class="tag">{if a.in_faq_2023 { "Named" } else { "Outline" }}</span></td>
                                    </tr>
                                }).collect_view()}
                            </tbody>
                        </table>
                    </div>
                </section>
                <div class="feature-grid">
                    {ho.tasks.iter().map(|t| {
                        let href = format!("/hands-on/{}", t.id);
                        let code = spec_no(&t.id);
                        view! {
                            <article class="feature-card">
                                <div class="row" style="justify-content:space-between">
                                    <span class="tag">{code}</span>
                                    <span class="small muted">{format!("{} · {} min", t.difficulty, t.minutes)}</span>
                                </div>
                                <h2 style="margin-top:0.5rem">{t.title.clone()}</h2>
                                <p class="small muted">{t.scenario.clone()}</p>
                                <A href=href attr:class="btn btn--primary btn--small" attr:style="margin-top:0.75rem">{ctx.tr("Open brief & IDE")}</A>
                            </article>
                        }
                    }).collect_view()}
                </div>
            </div>
        </div>
    }
}

#[component]
pub fn HandsOnDetailPage() -> impl IntoView {
    let ctx = use_ctx();
    let params = use_params_map();
    let show_sol = RwSignal::new(false);
    let sol_lang = RwSignal::new("python".to_string());

    view! {
        {move || {
            let tid = params.read().get("id").unwrap_or_default();
            let Some(task) = handson_data().tasks.iter().find(|t| t.id == tid) else {
                return view! { <div class="page"><h1>"Brief not found"</h1><A href="/hands-on" attr:class="btn">"All briefs"</A></div> }.into_any();
            };
            let sol = handson_solutions().get(&task.id);
            let default_stdin = sol.and_then(|s| s.stdin.clone()).unwrap_or_default();
            let tid_c = task.id.clone();

            view! {
                <div class="page" data-track="dict">
                    <ParallaxHero
                        form_code="HANDS-ON BRIEF"
                        kicker="DICT STAGE 2"
                        title=format!("{} — {}", spec_no(&task.id), task.title)
                        lead=task.scenario.clone()
                        watermark="CODE"
                        track="dict"
                    />
                    <div class="stack px-steady">
                        <section class="feature-card">
                            <h2>{ctx.tr("Requirements")}</h2>
                            <ul>{task.requirements.iter().map(|r| view! { <li>{r.clone()}</li> }).collect_view()}</ul>
                            {(!task.edge_cases.is_empty()).then(|| view! {
                                <h3>{ctx.tr("Edge cases to handle")}</h3>
                                <ul>{task.edge_cases.iter().map(|e| view! { <li>{e.clone()}</li> }).collect_view()}</ul>
                            })}
                        </section>

                        <HandsOnIde task_id=task.id.clone() default_stdin=default_stdin />

                        <section class="feature-card">
                            <h2>{ctx.tr("Self-check rubric")}</h2>
                            <div class="table-wrap">
                                <table class="data-table">
                                    <thead><tr><th>"Criterion"</th><th class="num">"Pts"</th><th>"Look for"</th></tr></thead>
                                    <tbody>
                                        {task.rubric.iter().map(|r| view! {
                                            <tr><td>{r.criterion.clone()}</td><td class="num">{r.points}</td><td class="small">{r.look_for.clone()}</td></tr>
                                        }).collect_view()}
                                    </tbody>
                                </table>
                            </div>
                            <ul class="checklist" style="margin-top:1rem">
                                {task.self_checks.iter().enumerate().map(|(idx, sc)| {
                                    let t1 = tid_c.clone();
                                    let t2 = tid_c.clone();
                                    view! {
                                        <li>
                                            <label>
                                                <input type="checkbox"
                                                    prop:checked=move || ctx.store.get().hands_on.get(&t1).map(|v| v.contains(&idx)).unwrap_or(false)
                                                    on:change=move |_| {
                                                        let k = t2.clone();
                                                        ctx.update_store(|st| {
                                                            let e = st.hands_on.entry(k).or_default();
                                                            if let Some(p) = e.iter().position(|&x| x == idx) { e.remove(p); }
                                                            else { e.push(idx); e.sort(); }
                                                        });
                                                    }
                                                />
                                                <span>{sc.clone()}</span>
                                            </label>
                                        </li>
                                    }
                                }).collect_view()}
                            </ul>
                        </section>

                        {sol.map(|s| {
                            let py = s.python.clone();
                            let jv = s.java.clone();
                            let cs = s.csharp.clone();
                            let js = s.javascript.clone();
                            view! {
                                <section class="feature-card">
                                    <div class="row" style="justify-content:space-between;align-items:center">
                                        <h2>{ctx.tr("Reference solution")}</h2>
                                        <button type="button" class="btn btn--small" on:click=move |_| show_sol.update(|v| *v = !*v)>
                                            {move || if show_sol.get() { ctx.tr("Hide solution") } else { ctx.tr("Reveal solution") }}
                                        </button>
                                    </div>
                                    {move || show_sol.get().then(|| {
                                        let code = match sol_lang.get().as_str() {
                                            "java" => jv.clone().unwrap_or_default(),
                                            "csharp" => cs.clone().unwrap_or_default(),
                                            "javascript" => js.clone().unwrap_or_default(),
                                            _ => py.clone().unwrap_or_default(),
                                        };
                                        view! {
                                            <div class="row" style="margin:0.5rem 0">
                                                {["python","java","csharp","javascript"].into_iter().map(|l| view! {
                                                    <button type="button" class="btn btn--quiet btn--small"
                                                        aria-pressed=move || if sol_lang.get() == l { "true" } else { "false" }
                                                        on:click=move |_| sol_lang.set(l.into())>{l}</button>
                                                }).collect_view()}
                                            </div>
                                            <pre class="ide-output">{code}</pre>
                                        }
                                    })}
                                </section>
                            }
                        })}
                    </div>
                </div>
            }.into_any()
        }}
    }
}
