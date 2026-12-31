use crate::state::{use_ctx, DisplayPrefs};
use kayamoto_shared::storage::mistake_ids;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::use_location;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

#[component]
pub fn DisplayControls() -> impl IntoView {
    let ctx = use_ctx();
    let open = RwSignal::new(false);

    // Close on Escape
    Effect::new(move |_| {
        if !open.get() { return; }
        let Some(win) = web_sys::window() else { return };
        let cb = Closure::<dyn FnMut(web_sys::KeyboardEvent)>::new(move |e: web_sys::KeyboardEvent| {
            if e.key() == "Escape" { open.set(false); }
        });
        let _ = win.add_event_listener_with_callback("keydown", cb.as_ref().unchecked_ref());
        cb.forget();
    });

    view! {
        <div class="display-controls">
            <button
                type="button"
                class="display-toggle"
                aria-expanded=move || if open.get() { "true" } else { "false" }
                aria-controls="display-panel"
                on:click=move |_| open.update(|v| *v = !*v)
            >
                <span aria-hidden="true">"◐"</span>" "{move || ctx.tr("Display")}
            </button>
            {move || open.get().then(|| view! {
                <div id="display-panel" class="display-panel" role="group" aria-label="Display settings">
                    <fieldset class="display-group">
                        <legend>{move || ctx.tr("Theme")}</legend>
                        <div class="display-seg">
                            <button type="button" aria-pressed=move || if ctx.prefs.get().theme == "light" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.theme = "light".into())>{move || ctx.tr("Light")}</button>
                            <button type="button" aria-pressed=move || if ctx.prefs.get().theme == "dark" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.theme = "dark".into())>{move || ctx.tr("Dark")}</button>
                            <button type="button" aria-pressed=move || if ctx.prefs.get().theme == "auto" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.theme = "auto".into())>{move || ctx.tr("Auto (system)")}</button>
                        </div>
                    </fieldset>
                    <fieldset class="display-group">
                        <legend>{move || ctx.tr("Text size")}</legend>
                        <div class="display-seg">
                            <button type="button" aria-pressed=move || if ctx.prefs.get().size == "normal" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.size = "normal".into())>{move || ctx.tr("Normal")}</button>
                            <button type="button" aria-pressed=move || if ctx.prefs.get().size == "large" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.size = "large".into())>{move || ctx.tr("Large")}</button>
                            <button type="button" aria-pressed=move || if ctx.prefs.get().size == "xlarge" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.size = "xlarge".into())>{move || ctx.tr("Extra large")}</button>
                        </div>
                    </fieldset>
                    <fieldset class="display-group">
                        <legend>{move || ctx.tr("Line spacing")}</legend>
                        <div class="display-seg">
                            <button type="button" aria-pressed=move || if ctx.prefs.get().spacing == "normal" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.spacing = "normal".into())>{move || ctx.tr("Normal")}</button>
                            <button type="button" aria-pressed=move || if ctx.prefs.get().spacing == "relaxed" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.spacing = "relaxed".into())>{move || ctx.tr("Relaxed")}</button>
                        </div>
                    </fieldset>
                    <fieldset class="display-group">
                        <legend>{move || ctx.tr("Reading font")}</legend>
                        <div class="display-seg">
                            <button type="button" aria-pressed=move || if ctx.prefs.get().font == "default" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.font = "default".into())>{move || ctx.tr("Default")}</button>
                            <button type="button" aria-pressed=move || if ctx.prefs.get().font == "readable" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.font = "readable".into())>{move || ctx.tr("Easy-read")}</button>
                        </div>
                    </fieldset>
                    <fieldset class="display-group">
                        <legend>{move || ctx.tr("Parallax motion")}</legend>
                        <div class="display-seg">
                            <button type="button" aria-pressed=move || if ctx.prefs.get().parallax == "on" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.parallax = "on".into())>{move || ctx.tr("On")}</button>
                            <button type="button" aria-pressed=move || if ctx.prefs.get().parallax == "off" { "true" } else { "false" }
                                on:click=move |_| ctx.update_prefs(|p| p.parallax = "off".into())>{move || ctx.tr("Off")}</button>
                        </div>
                    </fieldset>
                    <p class="display-note">{move || ctx.tr("Easy-read uses Atkinson Hyperlegible with wider letter and word spacing, which many readers with dyslexia or low vision find easier. Saved on this device only.")}</p>
                    <div class="row">
                        <button type="button" class="btn btn--small" on:click=move |_| ctx.update_prefs(|p| *p = DisplayPrefs::default())>
                            {move || ctx.tr("Reset display")}
                        </button>
                        <button type="button" class="btn btn--quiet btn--small" on:click=move |_| open.set(false)>
                            {move || ctx.tr("Close")}
                        </button>
                    </div>
                </div>
            })}
        </div>
    }
}

#[component]
pub fn Masthead() -> impl IntoView {
    let ctx = use_ctx();
    let loc = use_location();
    let menu_open = RwSignal::new(false);

    // Close mobile menu on route change
    Effect::new(move |_| {
        let _ = loc.pathname.get();
        menu_open.set(false);
    });

    // Close mobile menu on Escape
    Effect::new(move |_| {
        if !menu_open.get() { return; }
        let Some(win) = web_sys::window() else { return };
        let cb = Closure::<dyn FnMut(web_sys::KeyboardEvent)>::new(move |e: web_sys::KeyboardEvent| {
            if e.key() == "Escape" { menu_open.set(false); }
        });
        let _ = win.add_event_listener_with_callback("keydown", cb.as_ref().unchecked_ref());
        cb.forget();
    });

    let tracks = [
        ("/", "Study desk", "00"),
        ("/tracks/cse-professional", "Professional", "CSE·P"),
        ("/tracks/cse-subprofessional", "Subprofessional", "CSE·S"),
        ("/tracks/dict", "DICT", "ICT"),
    ];
    let tools = [
        ("/practice", "New set"),
        ("/mock", "Full mock"),
        ("/bank", "Question bank"),
        ("/review", "Review"),
        ("/history", "History"),
        ("/analytics", "Analytics"),
        ("/rooms", "Study rooms"),
        ("/notes", "My notes"),
        ("/print", "Print packs"),
        ("/glossary", "Glossary"),
        ("/hands-on", "Hands-on"),
        ("/news", "News"),
        ("/daily", "Daily question"),
        ("/exam-day", "Exam-day checklist"),
        ("/leaderboard", "Organization leaderboard"),
        ("/sources", "Sources"),
        ("/about", "About"),
        ("/account", "Account"),
    ];

    let review_badge = move || {
        let st = ctx.store.get();
        mistake_ids(&st.sessions).len() + st.bookmarks.len()
    };

    view! {
        <header class="mast no-print">
            <div class="mast-strip">
                <div class="mast-inner">
                    <span class="control">{move || ctx.tr("Independent reviewer · not a CSC or DICT publication")}</span>
                    <span class="control">
                        {move || match (ctx.user.get(), ctx.username.get()) {
                            (Some(_), Some(u)) => format!("Signed in as @{u}"),
                            (Some(_), None) => "Signed in".into(),
                            (None, _) => ctx.tr("Sign in to practice"),
                        }}
                    </span>
                    <div class="strip-controls">
                        <DisplayControls />
                        <div class="lang-controls" role="group" aria-label="Language">
                            <button type="button" aria-pressed=move || if ctx.lang.get() == "en" { "true" } else { "false" }
                                on:click=move |_| ctx.set_lang("en")>"EN"</button>
                            <button type="button" aria-pressed=move || if ctx.lang.get() == "fil" { "true" } else { "false" }
                                on:click=move |_| ctx.set_lang("fil")>"FIL"</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="mast-inner">
                <div class="mast-brand-row">
                    <A href="/" attr:class="mast-brand">
                        "Kaya Mo "<em>"’To"</em>
                        <span class="mast-sub">{move || ctx.tr("Reviewer for the Career Service and DICT ICT Proficiency exams")}</span>
                    </A>
                    <button
                        type="button"
                        class="btn btn--small mast-toggle"
                        aria-controls="site-nav"
                        aria-expanded=move || if menu_open.get() { "true" } else { "false" }
                        on:click=move |_| menu_open.update(|v| *v = !*v)
                    >
                        {move || if menu_open.get() { ctx.tr("Close") } else { ctx.tr("Menu") }}
                    </button>
                </div>
                <nav id="site-nav" aria-label="Primary" class=move || if menu_open.get() { "mast-nav is-open" } else { "mast-nav" }>
                    <div class="mast-tracks">
                        {tracks.into_iter().map(|(href, label, code)| {
                            let href_s = href.to_string();
                            view! {
                                <A href=href attr:class="mast-track-link"
                                    attr:aria-current=move || if loc.pathname.get() == href_s { Some("page") } else { None }>
                                    <span class="mast-track-code">{code}</span>
                                    <span>{move || ctx.tr(label)}</span>
                                </A>
                            }
                        }).collect_view()}
                    </div>
                    <div class="mast-tools">
                        {tools.into_iter().map(|(href, label)| {
                            let href_s = href.to_string();
                            let is_review = href == "/review";
                            view! {
                                <A href=href attr:class="mast-tool"
                                    attr:aria-current=move || if loc.pathname.get() == href_s { Some("page") } else { None }>
                                    {move || ctx.tr(label)}
                                    {move || (is_review && review_badge() > 0).then(|| view! {
                                        " "<span class="tag">{review_badge()}</span>
                                    })}
                                </A>
                            }
                        }).collect_view()}
                    </div>
                </nav>
            </div>
        </header>
    }
}
