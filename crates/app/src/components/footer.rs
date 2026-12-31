use crate::state::{local_get, local_set, use_ctx};
use crate::supabase;
use leptos::prelude::*;
use serde_json::json;

#[component]
pub fn Footer() -> impl IntoView {
    let ctx = use_ctx();
    let counters = RwSignal::new(None::<(u64, u64)>);

    Effect::new(move |_| {
        wasm_bindgen_futures::spawn_local(async move {
            let vid = local_get("kaya:visitor-id").unwrap_or_else(|| {
                let id = format!("v-{:x}", (js_sys::Date::now() as u64) ^ ((js_sys::Math::random() * 1e12) as u64));
                local_set("kaya:visitor-id", &id);
                id
            });
            let _ = supabase::rpc("record_site_visit", json!({"p_visitor_id": vid}), None).await;
            if let Ok(v) = supabase::rpc("get_site_counters", json!({}), None).await {
                let row = if v.is_array() { v.get(0).cloned().unwrap_or(v) } else { v };
                let browsers = row.get("unique_visitors").or_else(|| row.get("browsers")).and_then(|x| x.as_u64()).unwrap_or(0);
                let accounts = row.get("accounts").and_then(|x| x.as_u64()).unwrap_or(0);
                if browsers > 0 || accounts > 0 {
                    counters.set(Some((browsers, accounts)));
                }
            }
        });
    });

    view! {
        <footer class="site-footer no-print">
            <div class="site-footer-inner">
                <div>
                    <p class="small footer-disclaimer">{move || ctx.tr("Independent reviewer · not a CSC or DICT publication")}</p>
                    <p class="small">
                        <strong>"Kaya Mo ’To"</strong>" — "{move || ctx.tr("Independent study aid. It is not affiliated with or endorsed by the Civil Service Commission or the Department of Information and Communications Technology. Practice items are original and are not actual examination questions.")}
                    </p>
                    <p class="small muted">
                        {move || ctx.tr("Sign in before taking practice or exams. Accounts sync private progress to Supabase. Code runs send source to Judge0 only with your consent. Rebuilt in Rust & Leptos.")}
                    </p>
                    {move || counters.get().map(|(b, a)| view! {
                        <p class="small muted">{format!("{b} unique browsers · {a} accounts")}</p>
                    })}
                </div>
                <div class="small muted">
                    <p class="control">"EXAM FACTS: SEE SOURCES FOR DATES AND LINKS. CONFIRM CURRENT RULES WITH CSC OR DICT BEFORE EXAM DAY."</p>
                </div>
            </div>
        </footer>
    }
}
