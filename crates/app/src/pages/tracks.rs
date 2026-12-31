use crate::components::parallax_hero::ParallaxHero;
use crate::state::use_ctx;
use kayamoto_shared::content::{get_subject, sources_data, track_by_slug};
use kayamoto_shared::quiz::questions_for_track;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_params_map;

#[component]
pub fn TrackPage() -> impl IntoView {
    let ctx = use_ctx();
    let params = use_params_map();

    view! {
        {move || {
            let slug = params.read().get("slug").unwrap_or_default();
            let Some(track) = track_by_slug(&slug) else {
                return view! {
                    <div class="page"><h1>"Track not found"</h1><A href="/" attr:class="btn">"Back to study desk"</A></div>
                }.into_any();
            };
            let track_attr: &'static str = match track.id.as_str() {
                "cse-pro" => "cse-pro",
                "cse-sub" => "cse-sub",
                _ => "dict",
            };
            let wm: &'static str = match track_attr {
                "cse-pro" => "CSE·P",
                "cse-sub" => "CSE·S",
                _ => "ICT",
            };
            let cse_lvl = sources_data().cse_format.level(&track.id);
            let side = cse_lvl.map(|l| view! {
                <table class="meta-table">
                    <tbody>
                        <tr><th>"Test proper"</th><td>{format!("{} scored items", l.test_proper)}</td></tr>
                        <tr><th>"EDQ"</th><td>{format!("{} personal-data items", l.edq)}</td></tr>
                        <tr><th>"Time limit"</th><td>{l.time_limit.clone()}</td></tr>
                        <tr><th>"Passing"</th><td>{sources_data().cse_format.passing.clone()}</td></tr>
                    </tbody>
                </table>
            }.into_any());

            view! {
                <div class="page" data-track=track_attr>
                    <ParallaxHero
                        form_code="EXAM TRACK"
                        kicker=wm
                        title=track.name.clone()
                        lead=track.summary.clone()
                        watermark=wm
                        track=track_attr
                        side=side.unwrap_or_else(|| view! {
                            <div class="analytics-tile">
                                <p class="control">"2023 HISTORICAL GUIDANCE"</p>
                                <p class="small">"Written diagnostic + 6-hour hands-on coding exam. Confirm current rules directly with DICT."</p>
                                <A href="/hands-on" attr:class="btn btn--primary btn--small">"Open 16 hands-on briefs"</A>
                            </div>
                        }.into_any())
                    />

                    <div class="row" style="margin-bottom:var(--space-4)">
                        <A href="/practice" attr:class="btn btn--primary">{ctx.tr("Build practice set")}</A>
                        {(track_attr != "dict").then(|| view! {
                            <A href="/mock" attr:class="btn">{ctx.tr("Full mock")}</A>
                        })}
                        {(track_attr == "dict").then(|| view! {
                            <A href="/hands-on" attr:class="btn">{ctx.tr("Hands-on briefs & IDE")}</A>
                        })}
                        <A href="/print" attr:class="btn btn--quiet">{ctx.tr("Print packs")}</A>
                    </div>

                    <div class="feature-grid">
                        {track.subjects.iter().filter_map(|sid| get_subject(sid)).map(|sub| {
                            let cnt = questions_for_track(&track.id, &[sub.id.clone()]).len();
                            let learn_href = format!("/learn/{}", sub.id);
                            let print_href = format!("/print/{}", sub.id);
                            view! {
                                <article class="feature-card px-steady">
                                    <div class="row" style="justify-content:space-between">
                                        <span class="tag">{sub.coverage_basis.clone()}</span>
                                        <span class="small muted">{format!("{cnt} items")}</span>
                                    </div>
                                    <h2 style="margin-top:0.5rem">{sub.title.clone()}</h2>
                                    <p class="small muted">{sub.scope.clone()}</p>
                                    <div class="row" style="margin-top:0.75rem">
                                        <A href=learn_href attr:class="btn btn--primary btn--small">{ctx.tr("Read lesson")}</A>
                                        <A href=print_href attr:class="btn btn--quiet btn--small">{ctx.tr("1-page print")}</A>
                                    </div>
                                </article>
                            }
                        }).collect_view()}
                    </div>
                </div>
            }.into_any()
        }}
    }
}
