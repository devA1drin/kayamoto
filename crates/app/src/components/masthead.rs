use crate::state::{use_ctx, DisplayPrefs};
use crate::supabase;
use kayamoto_shared::storage::mistake_ids;
use leptos::prelude::*;
use leptos_router::components::A;
use leptos_router::hooks::{use_location, use_navigate};
use leptos_router::NavigateOptions;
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


struct NavItem {
    href: &'static str,
    label: &'static str,
    desc: &'static str,
    track: Option<&'static str>,
}

struct NavGroup {
    id: &'static str,
    label: &'static str,
    items: &'static [NavItem],
}

const GROUPS: &[NavGroup] = &[
    NavGroup { id: "study", label: "Study", items: &[
        NavItem { href: "/", label: "Study desk", desc: "Your starting point for all three exams", track: None },
        NavItem { href: "/practice", label: "New set", desc: "Short practice with explanations", track: None },
        NavItem { href: "/mock", label: "Full mock", desc: "Timed, full-length exam simulation", track: None },
        NavItem { href: "/daily", label: "Daily question", desc: "One question a day, with a streak", track: None },
        NavItem { href: "/bank", label: "Question bank", desc: "Browse every practice item", track: None },
        NavItem { href: "/review", label: "Review", desc: "Mistakes, bookmarks and spaced review", track: None },
        NavItem { href: "/history", label: "History", desc: "Past sets and mock results", track: None },
    ]},
    NavGroup { id: "tracks", label: "Tracks", items: &[
        NavItem { href: "/tracks/cse-professional", label: "Professional", desc: "CSE Professional: verbal, numerical, analytical, general information", track: Some("cse-pro") },
        NavItem { href: "/tracks/cse-subprofessional", label: "Subprofessional", desc: "CSE Subprofessional: adds clerical ability", track: Some("cse-sub") },
        NavItem { href: "/tracks/dict", label: "DICT", desc: "DICT ICT Proficiency: written diagnostic and hands-on", track: Some("dict") },
    ]},
    NavGroup { id: "tools", label: "Tools", items: &[
        NavItem { href: "/hands-on", label: "Hands-on", desc: "DICT coding briefs with the practice IDE", track: None },
        NavItem { href: "/analytics", label: "Analytics", desc: "Accuracy by subject and trend over time", track: None },
        NavItem { href: "/notes", label: "My notes", desc: "Lesson notes and highlights", track: None },
        NavItem { href: "/print", label: "Print packs", desc: "One-page printable reviewer sheets", track: None },
        NavItem { href: "/glossary", label: "Glossary", desc: "English and Filipino study terms", track: None },
    ]},
    NavGroup { id: "community", label: "Community", items: &[
        NavItem { href: "/rooms", label: "Study rooms", desc: "Take the same mock together with friends", track: None },
        NavItem { href: "/leaderboard", label: "Organization leaderboard", desc: "Opt-in weekly practice by school or group", track: None },
    ]},
    NavGroup { id: "resources", label: "Resources", items: &[
        NavItem { href: "/news", label: "News", desc: "Official CSC and DICT exam notices", track: None },
        NavItem { href: "/exam-day", label: "Exam-day checklist", desc: "What to bring and when to arrive", track: None },
        NavItem { href: "/sources", label: "Sources", desc: "Where every exam fact was checked", track: None },
        NavItem { href: "/about", label: "About", desc: "What this independent reviewer is", track: None },
    ]},
];

fn under(path: &str, prefix: &str) -> bool {
    path == prefix || path.starts_with(&format!("{prefix}/"))
}

fn item_active(href: &str, path: &str) -> bool {
    match href {
        "/" => path == "/",
        "/practice" => path == "/practice" || path.starts_with("/session") || under(path, "/drill"),
        "/review" => under(path, "/review"),
        "/hands-on" => under(path, "/hands-on"),
        "/print" => under(path, "/print"),
        "/rooms" => under(path, "/rooms"),
        h => under(path, h),
    }
}

fn group_active(group: &NavGroup, path: &str) -> bool {
    group.items.iter().any(|i| item_active(i.href, path)) || (group.id == "tracks" && path.starts_with("/learn"))
}

fn focus_selector(sel: &str) {
    if let Some(el) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.query_selector(sel).ok().flatten()) {
        if let Ok(h) = el.dyn_into::<web_sys::HtmlElement>() { let _ = h.focus(); }
    }
}

fn closest(target: &web_sys::EventTarget, sel: &str) -> bool {
    target.dyn_ref::<web_sys::Element>().and_then(|e| e.closest(sel).ok().flatten()).is_some()
}

#[component]
fn LangControls() -> impl IntoView {
    let ctx = use_ctx();
    view! {
        <div class="lang-controls" role="group" aria-label="Wika / Language">
            <button type="button" aria-pressed=move || if ctx.lang.get() == "en" { "true" } else { "false" }
                on:click=move |_| ctx.set_lang("en")>"EN"</button>
            <button type="button" aria-pressed=move || if ctx.lang.get() == "fil" { "true" } else { "false" }
                on:click=move |_| ctx.set_lang("fil")>"FIL"</button>
        </div>
    }
}

fn chevron() -> impl IntoView {
    view! {
        <svg class="nav-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
    }
}

/// Slim single-row masthead: logo, five grouped menus, Display/Language, and one sign-in CTA or account menu.
/// On small screens the groups move into a full-height drawer with collapsible sections.
#[component]
pub fn Masthead() -> impl IntoView {
    let ctx = use_ctx();
    let loc = use_location();
    let open_group = RwSignal::new(None::<&'static str>);
    let drawer = RwSignal::new(false);
    let drawer_section = RwSignal::new(None::<&'static str>);
    let user_menu = RwSignal::new(false);

    // Close every menu after navigating.
    Effect::new(move |prev: Option<String>| {
        let path = loc.pathname.get();
        if prev.as_ref().map(|p| p != &path).unwrap_or(false) {
            open_group.set(None);
            drawer.set(false);
            user_menu.set(false);
        }
        path
    });

    // Escape closes whichever menu is open and returns focus to its button.
    let key_cb = Closure::<dyn FnMut(web_sys::KeyboardEvent)>::new(move |e: web_sys::KeyboardEvent| {
        if e.key() != "Escape" { return; }
        if let Some(g) = open_group.get_untracked() {
            open_group.set(None);
            focus_selector(&format!("#site-nav button[aria-controls=\"nav-{g}\"]"));
        }
        if user_menu.get_untracked() {
            user_menu.set(false);
            focus_selector(".nav-user-btn");
        }
        if drawer.get_untracked() {
            drawer.set(false);
            focus_selector("button[aria-controls=\"site-drawer\"]");
        }
    });
    // Pointer down outside an open panel closes it (including other header controls such as Display).
    let ptr_cb = Closure::<dyn FnMut(web_sys::PointerEvent)>::new(move |e: web_sys::PointerEvent| {
        let Some(t) = e.target() else { return };
        if let Some(g) = open_group.get_untracked() {
            if !closest(&t, &format!("#nav-{g}")) && !closest(&t, &format!("button[aria-controls=\"nav-{g}\"]")) {
                open_group.set(None);
            }
        }
        if user_menu.get_untracked() && !closest(&t, "#user-menu") && !closest(&t, ".nav-user-btn") {
            user_menu.set(false);
        }
        if drawer.get_untracked() && !closest(&t, "#site-drawer") && !closest(&t, "button[aria-controls=\"site-drawer\"]") {
            drawer.set(false);
        }
    });
    if let Some(win) = web_sys::window() {
        let _ = win.add_event_listener_with_callback("keydown", key_cb.as_ref().unchecked_ref());
        if let Some(doc) = win.document() {
            let _ = doc.add_event_listener_with_callback("pointerdown", ptr_cb.as_ref().unchecked_ref());
        }
    }
    key_cb.forget();
    ptr_cb.forget();

    // Lock page scroll while the drawer is open.
    Effect::new(move |_| {
        let open = drawer.get();
        if let Some(body) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.body()) {
            let _ = body.style().set_property("overflow", if open { "hidden" } else { "" });
        }
    });

    let review_count = move || {
        let st = ctx.store.get();
        let mut ids = mistake_ids(&st.sessions);
        ids.sort();
        ids.dedup();
        let mut bm = st.bookmarks.clone();
        bm.sort();
        bm.dedup();
        ids.len() + bm.len()
    };

    let active_group = move || {
        let path = loc.pathname.get();
        GROUPS.iter().find(|g| group_active(g, &path)).map(|g| g.id)
    };

    let item_view = move |item: &'static NavItem, mobile: bool| {
        let href = item.href;
        let is_review = href == "/review";
        let track_class = if item.track.is_some() { "nav-item nav-item-track" } else { "nav-item" };
        view! {
            <li data-track=item.track>
                <A href=href attr:class=track_class
                    attr:aria-current=move || if item_active(href, &loc.pathname.get()) { Some("page") } else { None }
                    on:click=move |_| { open_group.set(None); if mobile { drawer.set(false); } }>
                    <span class="nav-item-label">
                        {move || ctx.tr(item.label)}
                        {move || (is_review && review_count() > 0).then(|| view! { <span class="nav-count">{review_count()}</span> })}
                    </span>
                    <span class="nav-item-desc">{move || ctx.tr(item.desc)}</span>
                </A>
            </li>
        }
    };

    let sign_out = move |_| {
        user_menu.set(false);
        drawer.set(false);
        let tok = ctx.user.get_untracked().map(|u| u.access_token.clone());
        let navigate = use_navigate();
        wasm_bindgen_futures::spawn_local(async move {
            if let Some(tok) = tok { supabase::sign_out(&tok).await; }
            ctx.user.set(None);
            ctx.username.set(None);
            navigate("/", NavigateOptions::default());
        });
    };
    let sign_out_drawer = sign_out.clone();

    let open_display = move |_| {
        user_menu.set(false);
        if let Some(btn) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.query_selector("header .display-toggle").ok().flatten()) {
            if let Ok(b) = btn.dyn_into::<web_sys::HtmlElement>() { b.click(); let _ = b.focus(); }
        }
    };

    view! {
        <header class="mast no-print nav-mast">
            <div class="mast-inner nav-bar">
                <A href="/" attr:class="mast-brand nav-brand" attr:aria-label="Kaya Mo ’To — Study desk">
                    "Kaya Mo "<em>"’To"</em>
                </A>

                <nav id="site-nav" aria-label="Site" class="nav-groups-wrap">
                    <ul class="nav-groups">
                        {GROUPS.iter().map(|g| {
                            let id = g.id;
                            view! {
                                <li class="nav-group">
                                    <button
                                        type="button"
                                        class="nav-group-btn"
                                        class:is-active=move || active_group() == Some(id)
                                        class:is-open=move || open_group.get() == Some(id)
                                        data-active=move || if active_group() == Some(id) { Some("true") } else { None }
                                        aria-expanded=move || if open_group.get() == Some(id) { "true" } else { "false" }
                                        aria-controls=format!("nav-{id}")
                                        on:click=move |_| {
                                            user_menu.set(false);
                                            open_group.update(|v| *v = if *v == Some(id) { None } else { Some(id) });
                                        }
                                        on:keydown=move |e: web_sys::KeyboardEvent| {
                                            let ids: Vec<&'static str> = GROUPS.iter().map(|g| g.id).collect();
                                            let idx = ids.iter().position(|x| *x == id).unwrap_or(0);
                                            match e.key().as_str() {
                                                "ArrowDown" => {
                                                    e.prevent_default();
                                                    open_group.set(Some(id));
                                                    let sel = format!("#nav-{id} a");
                                                    request_animation_frame(move || focus_selector(&sel));
                                                }
                                                "ArrowRight" | "ArrowLeft" => {
                                                    e.prevent_default();
                                                    let next = if e.key() == "ArrowRight" { (idx + 1) % ids.len() } else { (idx + ids.len() - 1) % ids.len() };
                                                    focus_selector(&format!("#site-nav button[aria-controls=\"nav-{}\"]", ids[next]));
                                                    if open_group.get_untracked().is_some() { open_group.set(Some(ids[next])); }
                                                }
                                                _ => {}
                                            }
                                        }
                                    >
                                        {move || ctx.tr(g.label)}
                                        {chevron()}
                                    </button>
                                    <ul id=format!("nav-{id}") class=if id == "tracks" { "nav-panel nav-panel-wide" } else { "nav-panel" }
                                        hidden=move || open_group.get() != Some(id)
                                        on:keydown=move |e: web_sys::KeyboardEvent| {
                                            let key = e.key();
                                            if !["ArrowDown", "ArrowUp", "Home", "End"].contains(&key.as_str()) { return; }
                                            e.prevent_default();
                                            let Some(doc) = web_sys::window().and_then(|w| w.document()) else { return };
                                            let Ok(list) = doc.query_selector_all(&format!("#nav-{id} a")) else { return };
                                            let n = list.length() as usize;
                                            if n == 0 { return; }
                                            let active = doc.active_element();
                                            let cur = (0..n).find(|i| list.item(*i as u32).and_then(|x| active.clone().map(|a| x.is_same_node(Some(a.unchecked_ref::<web_sys::Node>())))).unwrap_or(false));
                                            let next = match key.as_str() {
                                                "Home" => 0,
                                                "End" => n - 1,
                                                "ArrowDown" => cur.map(|c| (c + 1) % n).unwrap_or(0),
                                                _ => cur.map(|c| (c + n - 1) % n).unwrap_or(n - 1),
                                            };
                                            if let Some(el) = list.item(next as u32).and_then(|x| x.dyn_into::<web_sys::HtmlElement>().ok()) { let _ = el.focus(); }
                                        }
                                    >
                                        {g.items.iter().map(|item| item_view(item, false)).collect_view()}
                                    </ul>
                                </li>
                            }
                        }).collect_view()}
                    </ul>
                </nav>

                <div class="nav-actions">
                    <div class="strip-controls nav-prefs">
                        <DisplayControls />
                        <LangControls />
                    </div>
                    {move || match ctx.user.get() {
                        Some(_) => {
                            let handle = ctx.username.get().unwrap_or_else(|| "account".into());
                            let initial = handle.chars().next().map(|c| c.to_uppercase().to_string()).unwrap_or_else(|| "A".into());
                            let label = format!("@{handle}");
                            view! {
                                <div class="nav-user">
                                    <button type="button" class="nav-user-btn" aria-label=label.clone()
                                        aria-expanded=move || if user_menu.get() { "true" } else { "false" }
                                        aria-controls="user-menu"
                                        on:click=move |_| { open_group.set(None); user_menu.update(|v| *v = !*v); }>
                                        <span class="nav-avatar" aria-hidden="true">{initial}</span>
                                        <span class="nav-user-name">{label.clone()}</span>
                                        {chevron()}
                                    </button>
                                    <div id="user-menu" class="nav-user-panel" hidden=move || !user_menu.get()>
                                        <p class="nav-user-head">{move || ctx.tr("Signed in as")} " "<strong>{format!("@{handle}")}</strong></p>
                                        <A href="/account" attr:class="nav-user-item" on:click=move |_| user_menu.set(false)>{move || ctx.tr("Account")}</A>
                                        <button type="button" class="nav-user-item" on:click=open_display>{move || ctx.tr("Display settings")}</button>
                                        <div class="nav-user-lang"><span>{move || ctx.tr("Language")}</span><LangControls /></div>
                                        <button type="button" class="nav-user-item nav-user-out" on:click=sign_out.clone()>{move || ctx.tr("Sign out")}</button>
                                    </div>
                                </div>
                            }.into_any()
                        }
                        None => view! { <A href="/account" attr:class="btn btn--primary btn--small nav-cta">{move || ctx.tr("Sign in")}</A> }.into_any(),
                    }}
                    <button
                        type="button"
                        class="nav-menu-btn"
                        aria-expanded=move || if drawer.get() { "true" } else { "false" }
                        aria-controls="site-drawer"
                        aria-label=move || if drawer.get() { ctx.tr("Close menu") } else { ctx.tr("Open menu") }
                        on:click=move |_| {
                            if !drawer.get_untracked() { drawer_section.set(active_group()); }
                            drawer.update(|v| *v = !*v);
                        }
                    >
                        <span class="nav-burger" class:is-open=move || drawer.get() aria-hidden="true"><i></i><i></i><i></i></span>
                    </button>
                </div>
            </div>
        </header>

        // Drawer and scrim live outside <header>: its backdrop-filter would otherwise become their containing block.
        {move || drawer.get().then(|| view! { <div class="nav-scrim no-print" aria-hidden="true" on:click=move |_| drawer.set(false)></div> })}
        <div id="site-drawer" class="nav-drawer no-print" hidden=move || !drawer.get() role="dialog" aria-modal="true" aria-label="Site menu">
            <nav aria-label="Site sections" class="nav-drawer-nav">
                {GROUPS.iter().map(|g| {
                    let id = g.id;
                    view! {
                        <section class="nav-drawer-group">
                            <button type="button" class="nav-drawer-head"
                                class:is-active=move || active_group() == Some(id)
                                aria-expanded=move || if drawer_section.get() == Some(id) { "true" } else { "false" }
                                aria-controls=format!("drawer-{id}")
                                on:click=move |_| drawer_section.update(|v| *v = if *v == Some(id) { None } else { Some(id) })>
                                {move || ctx.tr(g.label)}
                                {chevron()}
                            </button>
                            <ul id=format!("drawer-{id}") class="nav-drawer-list" hidden=move || drawer_section.get() != Some(id)>
                                {g.items.iter().map(|item| item_view(item, true)).collect_view()}
                            </ul>
                        </section>
                    }
                }).collect_view()}
            </nav>
            <div class="nav-drawer-foot">
                <div class="nav-drawer-prefs">
                    <span class="nav-drawer-pref-label">{move || ctx.tr("Language")}</span>
                    <LangControls />
                </div>
                {move || if ctx.user.get().is_some() {
                    let handle = ctx.username.get().unwrap_or_else(|| "account".into());
                    view! {
                        <div class="nav-drawer-account">
                            <A href="/account" attr:class="btn" on:click=move |_| drawer.set(false)>{move || ctx.tr("Account")} " · @" {handle}</A>
                            <button type="button" class="btn btn--quiet" on:click=sign_out_drawer.clone()>{move || ctx.tr("Sign out")}</button>
                        </div>
                    }.into_any()
                } else {
                    view! { <A href="/account" attr:class="btn btn--primary" on:click=move |_| drawer.set(false)>{move || ctx.tr("Sign in")}</A> }.into_any()
                }}
                <p class="nav-drawer-note">{move || ctx.tr("Independent reviewer · not a CSC or DICT publication")}</p>
            </div>
        </div>
    }
}
