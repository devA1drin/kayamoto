use crate::state::use_ctx;
use gloo_net::http::Request;
use kayamoto_shared::storage::CodeDraft;
use leptos::prelude::*;
use serde_json::{json, Value};
use wasm_bindgen::prelude::*;

#[wasm_bindgen(inline_js = r#"
let cmScriptPromise = null;
function loadCmIsland() {
  if (window.KayaCodeEditor) return Promise.resolve();
  if (!cmScriptPromise) {
    cmScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/islands/codemirror-island.js";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("codemirror island failed"));
      document.head.appendChild(s);
    });
  }
  return cmScriptPromise;
}
export function mount_cm(el, value, lang, onChange) {
  if (!el) return;
  loadCmIsland().then(() => {
    if (window.KayaCodeEditor) window.KayaCodeEditor.mount(el, value, lang, onChange);
  }).catch(() => {});
}
export function set_cm_value(el, value) {
  if (el && window.KayaCodeEditor) window.KayaCodeEditor.setValue(el, value);
}
export function destroy_cm(el) {
  if (el && window.KayaCodeEditor) window.KayaCodeEditor.destroy(el);
}
"#)]
extern "C" {
    fn mount_cm(el: &web_sys::HtmlElement, value: &str, lang: &str, on_change: &js_sys::Function);
    fn set_cm_value(el: &web_sys::HtmlElement, value: &str);
    fn destroy_cm(el: &web_sys::HtmlElement);
}

fn starter_code(lang: &str) -> &'static str {
    match lang {
        "java" => "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    System.out.println(\"Ready\");\n  }\n}\n",
        "csharp" => "using System;\nclass Program {\n  static void Main() {\n    Console.WriteLine(\"Ready\");\n  }\n}\n",
        "python" => "import sys\nprint(\"Ready\")\n",
        _ => "const fs = require('fs');\nconsole.log('Ready');\n",
    }
}

fn judge0_lang_id(lang: &str) -> u32 {
    match lang {
        "csharp" => 51,
        "java" => 62,
        "javascript" => 63,
        _ => 71, // python
    }
}

#[component]
pub fn HandsOnIde(task_id: String, default_stdin: String) -> impl IntoView {
    let ctx = use_ctx();
    let lang = RwSignal::new("python".to_string());
    let stdin_val = RwSignal::new(default_stdin);
    let output = RwSignal::new(String::new());
    let running = RwSignal::new(false);
    let ask_consent = RwSignal::new(false);
    let host_ref = NodeRef::<leptos::html::Div>::new();

    let tid_sv = StoredValue::new(task_id.clone());
    let draft_key = move || format!("{}:{}", tid_sv.get_value(), lang.get());
    let current_code = move || {
        let k = draft_key();
        ctx.store.get_untracked().code_drafts.get(&k).map(|d| d.code.clone()).unwrap_or_else(|| starter_code(&lang.get_untracked()).to_string())
    };
    let code_sig = RwSignal::new(current_code());

    Effect::new(move |_| {
        let l = lang.get();
        let initial = current_code();
        code_sig.set(initial.clone());
        if let Some(el) = host_ref.get() {
            let dk = draft_key();
            let cb = Closure::<dyn FnMut(String)>::new(move |next: String| {
                code_sig.set(next.clone());
                let key = dk.clone();
                ctx.update_store(|st| {
                    st.code_drafts.insert(key, CodeDraft { code: next, updated_at: js_sys::Date::now() });
                });
            });
            mount_cm(&el, &initial, &l, cb.as_ref().unchecked_ref());
            cb.forget();
        }
    });

    on_cleanup(move || {
        if let Some(el) = host_ref.get_untracked() { destroy_cm(&el); }
    });

    let do_run = move || {
        let user_opt = ctx.user.get_untracked();
        if user_opt.is_none() {
            output.set("Sign in before running code.".into());
            return;
        }
        running.set(true);
        output.set("Running via Judge0…".into());
        let src = code_sig.get_untracked();
        let sin = stdin_val.get_untracked();
        let lid = judge0_lang_id(&lang.get_untracked());
        let tok = user_opt.map(|u| u.access_token).unwrap_or_default();
        wasm_bindgen_futures::spawn_local(async move {
            let resp = Request::post("/api/runner")
                .header("Authorization", &format!("Bearer {tok}"))
                .json(&json!({"language_id": lid, "source_code": src, "stdin": sin}))
                .unwrap()
                .send().await;
            match resp {
                Ok(r) => {
                    let v: Value = r.json().await.unwrap_or_else(|_| json!({"error":"Runner unavailable"}));
                    if let Some(err) = v.get("error").and_then(|x| x.as_str()) {
                        output.set(err.to_string());
                    } else {
                        let status = v.get("status").and_then(|s| s.get("description")).and_then(|x| x.as_str()).unwrap_or("Done");
                        let stdout = v.get("stdout").and_then(|x| x.as_str()).unwrap_or("");
                        let stderr = v.get("stderr").and_then(|x| x.as_str()).unwrap_or("");
                        let comp = v.get("compile_output").and_then(|x| x.as_str()).unwrap_or("");
                        output.set(format!("Status: {status}\n{comp}{stdout}{stderr}").trim().to_string());
                    }
                }
                Err(_) => output.set("Runner needs a working connection. Your saved code is unchanged.".into()),
            }
            running.set(false);
        });
    };

    let on_run_click = move |_| {
        if !ctx.store.get_untracked().settings.runner_consent {
            ask_consent.set(true);
        } else {
            do_run();
        }
    };

    view! {
        <section class="feature-card px-steady">
            <div class="row" style="justify-content:space-between;align-items:center">
                <h2>{move || ctx.tr("Practice IDE (CodeMirror 6 + Judge0)")}</h2>
                <div class="row">
                    <select aria-label="Language" on:change=move |e| lang.set(event_target_value(&e))>
                        <option value="python" selected=move || lang.get() == "python">"Python 3"</option>
                        <option value="java" selected=move || lang.get() == "java">"Java"</option>
                        <option value="csharp" selected=move || lang.get() == "csharp">"C#"</option>
                        <option value="javascript" selected=move || lang.get() == "javascript">"JavaScript (Node)"</option>
                    </select>
                    <button type="button" class="btn btn--quiet btn--small" on:click=move |_| {
                        let def = starter_code(&lang.get_untracked()).to_string();
                        code_sig.set(def.clone());
                        if let Some(el) = host_ref.get_untracked() { set_cm_value(&el, &def); }
                    }>{move || ctx.tr("Reset code")}</button>
                    <button type="button" class="btn btn--primary btn--small" disabled=move || running.get() on:click=on_run_click>
                        {move || if running.get() { ctx.tr("Running…") } else { ctx.tr("Run code") }}
                    </button>
                </div>
            </div>
            {move || ask_consent.get().then(|| view! {
                <div class="note" role="alert" style="margin:0.75rem 0">
                    <p><strong>{ctx.tr("Send code to Judge0?")}</strong>" "{ctx.tr("Running code sends your source code and standard input to the shared Judge0 CE runner (ce.judge0.com). Do not include personal data or secrets.")}</p>
                    <div class="row" style="margin-top:6px">
                        <button type="button" class="btn btn--primary btn--small" on:click=move |_| {
                            ctx.update_store(|st| st.settings.runner_consent = true);
                            ask_consent.set(false);
                            do_run();
                        }>{ctx.tr("I consent — run code")}</button>
                        <button type="button" class="btn btn--quiet btn--small" on:click=move |_| ask_consent.set(false)>{ctx.tr("Cancel")}</button>
                    </div>
                </div>
            })}
            <div node_ref=host_ref class="ide-host" style="margin-top:0.75rem"></div>
            <label style="display:grid;gap:4px;margin-top:0.75rem">
                <span class="small"><strong>{move || ctx.tr("Standard input (stdin)")}</strong></span>
                <textarea rows="3" prop:value=move || stdin_val.get() on:input=move |e| stdin_val.set(event_target_value(&e)) />
            </label>
            {move || (!output.get().is_empty()).then(|| view! {
                <pre class="ide-output" style="margin-top:0.75rem" aria-live="polite">{output.get()}</pre>
            })}
        </section>
    }
}
