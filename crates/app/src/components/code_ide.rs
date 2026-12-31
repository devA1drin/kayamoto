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
        "java" => "import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    // TODO: read the spec, process input and print the required output.\n  }\n}\n",
        "csharp" => "using System;\nclass Program {\n  static void Main() {\n    // TODO: use Console.ReadLine() and Console.WriteLine().\n  }\n}\n",
        "python" => "import sys\n# TODO: process sys.stdin and print the required output.\n",
        _ => "const input = require(\"fs\").readFileSync(0, \"utf8\");\n// TODO: process input and print the required output.\n",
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

fn normalize_output(v: &str) -> String {
    v.replace("\r\n", "\n").trim_end_matches('\n').to_string()
}

fn crc32(data: &[u8]) -> u32 {
    let mut crc = 0xffff_ffffu32;
    for &b in data {
        crc ^= b as u32;
        for _ in 0..8 {
            crc = if crc & 1 != 0 { (crc >> 1) ^ 0xedb8_8320 } else { crc >> 1 };
        }
    }
    !crc
}

/// Minimal ZIP (stored, no compression) of the given fixture files, base64-encoded for Judge0 `additional_files`.
fn fixtures_zip_b64(files: &[(String, String)]) -> Option<String> {
    use base64::Engine;
    let safe: Vec<&(String, String)> = files.iter().filter(|(n, _)| {
        !n.is_empty() && !n.contains("..") && n.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '.' | '/' | '-'))
    }).collect();
    if safe.is_empty() { return None; }
    let mut out: Vec<u8> = Vec::new();
    let mut central: Vec<u8> = Vec::new();
    for (name, content) in &safe {
        let data = content.as_bytes();
        let crc = crc32(data);
        let offset = out.len() as u32;
        let n = name.as_bytes();
        out.extend_from_slice(&0x0403_4b50u32.to_le_bytes());
        out.extend_from_slice(&20u16.to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes());
        out.extend_from_slice(&crc.to_le_bytes());
        out.extend_from_slice(&(data.len() as u32).to_le_bytes());
        out.extend_from_slice(&(data.len() as u32).to_le_bytes());
        out.extend_from_slice(&(n.len() as u16).to_le_bytes());
        out.extend_from_slice(&0u16.to_le_bytes());
        out.extend_from_slice(n);
        out.extend_from_slice(data);

        central.extend_from_slice(&0x0201_4b50u32.to_le_bytes());
        central.extend_from_slice(&20u16.to_le_bytes());
        central.extend_from_slice(&20u16.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&crc.to_le_bytes());
        central.extend_from_slice(&(data.len() as u32).to_le_bytes());
        central.extend_from_slice(&(data.len() as u32).to_le_bytes());
        central.extend_from_slice(&(n.len() as u16).to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&0u16.to_le_bytes());
        central.extend_from_slice(&0u32.to_le_bytes());
        central.extend_from_slice(&offset.to_le_bytes());
        central.extend_from_slice(n);
    }
    let cd_offset = out.len() as u32;
    let cd_size = central.len() as u32;
    out.extend_from_slice(&central);
    out.extend_from_slice(&0x0605_4b50u32.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    out.extend_from_slice(&(safe.len() as u16).to_le_bytes());
    out.extend_from_slice(&(safe.len() as u16).to_le_bytes());
    out.extend_from_slice(&cd_size.to_le_bytes());
    out.extend_from_slice(&cd_offset.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    Some(base64::engine::general_purpose::STANDARD.encode(out))
}

#[component]
pub fn HandsOnIde(
    task_id: String,
    #[prop(default = String::new())] sample_input: String,
    #[prop(default = String::new())] sample_output: String,
    #[prop(default = Vec::new())] fixtures: Vec<(String, String)>,
    #[prop(default = false)] database: bool,
) -> impl IntoView {
    let ctx = use_ctx();
    // Master parity: Java is the default reference language for DICT hands-on work.
    let lang = RwSignal::new("java".to_string());
    let stdin_val = RwSignal::new(sample_input.clone());
    let output = RwSignal::new(String::new());
    let actual = RwSignal::new(None::<String>);
    let diagnostics = RwSignal::new(String::new());
    let running = RwSignal::new(false);
    let ask_consent = RwSignal::new(false);
    let host_ref = NodeRef::<leptos::html::Div>::new();
    let expected = StoredValue::new(sample_output.clone());
    let fixtures_sv = StoredValue::new(fixtures.clone());
    let sample_input_sv = StoredValue::new(sample_input.clone());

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
                    st.code_drafts.insert(key, CodeDraft { code: next, updated_at: js_sys::Date::now(), passed: false });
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
        output.set(String::new());
        actual.set(None);
        diagnostics.set(String::new());
        let src = code_sig.get_untracked();
        let sin = stdin_val.get_untracked();
        let lid = judge0_lang_id(&lang.get_untracked());
        let tok = user_opt.map(|u| u.access_token).unwrap_or_default();
        let key = draft_key();
        let extra = fixtures_zip_b64(&fixtures_sv.get_value());
        wasm_bindgen_futures::spawn_local(async move {
            let mut body = json!({"language_id": lid, "source_code": src, "stdin": sin});
            if let Some(z) = extra { body["additional_files"] = Value::String(z); }
            let resp = Request::post("/api/runner")
                .header("Authorization", &format!("Bearer {tok}"))
                .json(&body)
                .unwrap()
                .send().await;
            match resp {
                Ok(r) => {
                    let v: Value = r.json().await.unwrap_or_else(|_| json!({"error":"Runner unavailable"}));
                    if let Some(err) = v.get("error").and_then(|x| x.as_str()) {
                        output.set(err.to_string());
                    } else {
                        let status = v.get("status").and_then(|s| s.get("description")).and_then(|x| x.as_str()).unwrap_or("Done").to_string();
                        let status_id = v.get("status").and_then(|s| s.get("id")).and_then(|x| x.as_u64()).unwrap_or(0);
                        let stdout = v.get("stdout").and_then(|x| x.as_str()).unwrap_or("").to_string();
                        let stderr = v.get("stderr").and_then(|x| x.as_str()).unwrap_or("");
                        let comp = v.get("compile_output").and_then(|x| x.as_str()).unwrap_or("");
                        let message = v.get("message").and_then(|x| x.as_str()).unwrap_or("");
                        diagnostics.set(format!("{comp}{stderr}{message}").trim().to_string());
                        let passed = status_id == 3 && normalize_output(&stdout) == normalize_output(&expected.get_value());
                        let code_now = src.clone();
                        ctx.update_store(|st| {
                            st.code_drafts.insert(key.clone(), CodeDraft { code: code_now, updated_at: js_sys::Date::now(), passed });
                        });
                        output.set(if passed { format!("Status: {status} · Sample output matched") } else { format!("Status: {status}") });
                        actual.set(Some(stdout));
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

    let has_fixtures = !fixtures.is_empty();
    view! {
        {move || if ctx.user.get().is_none() {
            let href = format!("/account?next={}", js_sys::encode_uri_component(&format!("/hands-on/{}", tid_sv.get_value())).as_string().unwrap_or_default());
            view! {
                <section class="feature-card px-steady">
                    <h2>{ctx.tr("Sign up to start coding practice")}</h2>
                    <p>{ctx.tr("Read the task freely. An account is required before editing and running a solution. Code runs also need an internet connection.")}</p>
                    <a class="btn btn--primary" href=href>{ctx.tr("Sign up or sign in")}</a>
                </section>
            }.into_any()
        } else {
            view! {
                <section class="feature-card px-steady">
                    <div class="row" style="justify-content:space-between;align-items:center">
                        <h2>{move || ctx.tr("Practice IDE (CodeMirror 6 + Judge0)")}</h2>
                        <div class="row">
                            <select aria-label="Language" on:change=move |e| lang.set(event_target_value(&e))>
                                <option value="java" selected=move || lang.get() == "java">"Java"</option>
                                <option value="csharp" selected=move || lang.get() == "csharp">"C#"</option>
                                <option value="python" selected=move || lang.get() == "python">"Python · extra practice"</option>
                                <option value="javascript" selected=move || lang.get() == "javascript">"JavaScript · extra practice"</option>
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
                    {database.then(|| view! {
                        <p class="note small">{ctx.tr("Database exercises may require SQLite drivers unavailable in this shared sandbox. You can still edit and save; use the local setup in the spec for database integration. No pass is claimed when compilation fails.")}</p>
                    })}
                    {has_fixtures.then(|| view! {
                        <p class="note small">{ctx.tr("Given fixture files are included in the run. The check compares stdout only; generated files, persistence and the full rubric still need your own review.")}</p>
                    })}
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
                        <textarea rows="4" prop:value=move || stdin_val.get() on:input=move |e| stdin_val.set(event_target_value(&e)) />
                    </label>
                    <div class="row" style="margin-top:6px">
                        <button type="button" class="btn btn--quiet btn--small" on:click=move |_| stdin_val.set(sample_input_sv.get_value())>{ctx.tr("Use sample input")}</button>
                    </div>
                    {move || (!output.get().is_empty()).then(|| view! {
                        <p class="small" style="margin-top:0.75rem" aria-live="polite"><strong>{output.get()}</strong></p>
                    })}
                    <div class="feature-grid" style="margin-top:0.5rem">
                        <div><h3 class="small">{ctx.tr("stdin · sample 1")}</h3><pre class="ide-output" tabindex="0">{sample_input_sv.get_value()}</pre></div>
                        <div><h3 class="small">{ctx.tr("Expected stdout")}</h3><pre class="ide-output" tabindex="0">{expected.get_value()}</pre></div>
                        <div><h3 class="small">{ctx.tr("Actual stdout")}</h3><pre class="ide-output" tabindex="0">{move || actual.get().unwrap_or_else(|| "—".into())}</pre></div>
                    </div>
                    {move || (!diagnostics.get().is_empty()).then(|| view! {
                        <div><h3 class="small">{ctx.tr("Compiler / runtime diagnostics")}</h3><pre class="ide-output">{diagnostics.get()}</pre></div>
                    })}
                </section>
            }.into_any()
        }}
    }
}
