use crate::state::use_ctx;
use leptos::prelude::*;
use leptos_router::hooks::{use_location, use_navigate};

/// Enforces mandatory sign-in on protected routes.
/// Redirects to `/account?next=<path>` (plus `&service=unavailable` if Supabase was unreachable).
#[component]
pub fn Protected(children: ChildrenFn) -> impl IntoView {
    let ctx = use_ctx();
    let loc = use_location();
    let navigate = use_navigate();

    Effect::new(move |_| {
        if !ctx.auth_ready.get() { return; }
        if ctx.user.get().is_none() {
            let path = loc.pathname.get();
            // Already on the sign-in page (e.g. after this effect redirected): keep the original ?next=.
            if path.starts_with("/account") { return; }
            let encoded = js_sys::encode_uri_component(&path).as_string().unwrap_or_else(|| "/".into());
            let dest = if ctx.service_unreachable.get() {
                format!("/account?next={encoded}&service=unavailable")
            } else {
                format!("/account?next={encoded}")
            };
            navigate(&dest, Default::default());
        }
    });

    view! {
        {move || {
            if !ctx.auth_ready.get() {
                view! { <div class="page"><p class="muted">{ctx.tr("Checking your study account…")}</p></div> }.into_any()
            } else if ctx.user.get().is_some() {
                children().into_any()
            } else {
                view! { <div class="page"><p class="muted">{ctx.tr("Redirecting to sign in…")}</p></div> }.into_any()
            }
        }}
    }
}
