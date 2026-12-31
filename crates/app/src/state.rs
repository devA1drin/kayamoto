use crate::supabase::{self, AuthCheckResult, AuthUser};
use kayamoto_shared::content::translate;
use kayamoto_shared::storage::{parse_state, scope_key, StoredState};
use leptos::prelude::*;
use serde::{Deserialize, Serialize};
use wasm_bindgen::JsCast;

pub const PREFS_KEY: &str = "kaya:display";
pub const LANG_KEY: &str = "kaya:lang";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct DisplayPrefs {
    pub theme: String,
    pub size: String,
    pub spacing: String,
    pub font: String,
    pub parallax: String,
}

impl Default for DisplayPrefs {
    fn default() -> Self {
        Self {
            theme: "light".into(),
            size: "normal".into(),
            spacing: "normal".into(),
            font: "default".into(),
            parallax: "on".into(),
        }
    }
}

pub fn load_prefs() -> DisplayPrefs {
    let raw = local_get(PREFS_KEY);
    let v: serde_json::Value = raw.and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
    let get = |k: &str, allowed: &[&str], def: &str| -> String {
        v.get(k).and_then(|x| x.as_str()).filter(|s| allowed.contains(s)).unwrap_or(def).to_string()
    };
    DisplayPrefs {
        theme: get("theme", &["light", "dark", "auto"], "light"),
        size: get("size", &["normal", "large", "xlarge"], "normal"),
        spacing: get("spacing", &["normal", "relaxed"], "normal"),
        font: get("font", &["default", "readable"], "default"),
        parallax: get("parallax", &["on", "off"], "on"),
    }
}

pub fn apply_prefs(p: &DisplayPrefs) {
    let Some(win) = web_sys::window() else { return };
    let Some(root) = win.document().and_then(|d| d.document_element()).and_then(|e| e.dyn_into::<web_sys::HtmlElement>().ok()) else { return };
    let prefers_dark = win.match_media("(prefers-color-scheme: dark)").ok().flatten().map(|m| m.matches()).unwrap_or(false);
    let scheme = if p.theme == "dark" || (p.theme == "auto" && prefers_dark) { "dark" } else { "light" };
    let ds = root.dataset();
    let _ = ds.set("theme", &p.theme);
    let _ = ds.set("scheme", scheme);
    let _ = ds.set("size", &p.size);
    let _ = ds.set("spacing", &p.spacing);
    let _ = ds.set("font", &p.font);
    let _ = ds.set("parallax", &p.parallax);
}

pub fn local_get(key: &str) -> Option<String> {
    web_sys::window()?.local_storage().ok()??.get_item(key).ok()?
}

pub fn local_set(key: &str, val: &str) {
    if let Some(st) = web_sys::window().and_then(|w| w.local_storage().ok()).flatten() {
        let _ = st.set_item(key, val);
    }
}

#[derive(Clone, Copy)]
pub struct AppCtx {
    pub store: RwSignal<StoredState>,
    pub user: RwSignal<Option<AuthUser>>,
    pub username: RwSignal<Option<String>>,
    pub auth_ready: RwSignal<bool>,
    pub service_unreachable: RwSignal<bool>,
    pub lang: RwSignal<String>,
    pub prefs: RwSignal<DisplayPrefs>,
}

impl AppCtx {
    pub fn init() -> Self {
        let initial_lang = local_get(LANG_KEY).filter(|s| s == "fil").unwrap_or_else(|| "en".into());
        let initial_prefs = load_prefs();
        apply_prefs(&initial_prefs);
        let initial_store = parse_state(local_get(&scope_key(None)).as_deref());

        let ctx = Self {
            store: RwSignal::new(initial_store),
            user: RwSignal::new(None),
            username: RwSignal::new(None),
            auth_ready: RwSignal::new(false),
            service_unreachable: RwSignal::new(false),
            lang: RwSignal::new(initial_lang),
            prefs: RwSignal::new(initial_prefs),
        };

        // Initial auth check + account progress sync
        let c = ctx;
        wasm_bindgen_futures::spawn_local(async move {
            match supabase::check_session().await {
                AuthCheckResult::SignedIn(u) => {
                    let uid = u.id.clone();
                    let tok = u.access_token.clone();
                    let meta_name = u.username.clone();
                    c.user.set(Some(u));
                    c.service_unreachable.set(false);
                    let scoped = parse_state(local_get(&scope_key(Some(&uid))).as_deref());
                    c.store.set(scoped.clone());
                    let prof_name = supabase::fetch_profile_username(&uid, &tok).await.or(meta_name);
                    c.username.set(prof_name);
                    if let Ok(merged) = supabase::sync_account_progress(&uid, &tok, &scoped).await {
                        if let Ok(json) = serde_json::to_string(&merged) {
                            local_set(&scope_key(Some(&uid)), &json);
                        }
                        c.store.set(merged);
                    }
                    c.auth_ready.set(true);
                }
                AuthCheckResult::SignedOut => {
                    c.user.set(None);
                    c.username.set(None);
                    c.service_unreachable.set(false);
                    c.auth_ready.set(true);
                }
                AuthCheckResult::Unreachable => {
                    c.user.set(None);
                    c.service_unreachable.set(true);
                    c.auth_ready.set(true);
                }
            }
        });

        ctx
    }

    pub fn tr(&self, text: &str) -> String {
        let l = self.lang.get();
        translate(text, &l).to_string()
    }

    pub fn set_lang(&self, next: &str) {
        let val = if next == "fil" { "fil" } else { "en" };
        local_set(LANG_KEY, val);
        if let Some(el) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.document_element()) {
            let _ = el.set_attribute("lang", val);
        }
        self.lang.set(val.to_string());
    }

    pub fn update_prefs(&self, f: impl FnOnce(&mut DisplayPrefs)) {
        let mut next = self.prefs.get_untracked();
        f(&mut next);
        if let Ok(s) = serde_json::to_string(&next) {
            local_set(PREFS_KEY, &s);
        }
        apply_prefs(&next);
        self.prefs.set(next);
    }

    pub fn update_store(&self, f: impl FnOnce(&mut StoredState)) {
        let mut next = self.store.get_untracked();
        f(&mut next);
        let uid = self.user.get_untracked().map(|u| u.id);
        if let Ok(s) = serde_json::to_string(&next) {
            local_set(&scope_key(uid.as_deref()), &s);
        }
        self.store.set(next.clone());
        if let Some(u) = self.user.get_untracked() {
            wasm_bindgen_futures::spawn_local(async move {
                let _ = supabase::sync_account_progress(&u.id, &u.access_token, &next).await;
            });
        }
    }
}

pub fn use_ctx() -> AppCtx {
    expect_context::<AppCtx>()
}
