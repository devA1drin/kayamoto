use crate::state::use_ctx;
use leptos::prelude::*;
use wasm_bindgen::prelude::*;

#[wasm_bindgen(inline_js = r#"
let tutorScriptPromise = null;
function loadTutorIsland() {
  if (window.KayaTutor) return Promise.resolve();
  if (!tutorScriptPromise) {
    tutorScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/islands/tutor-island.js";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("tutor island failed"));
      document.head.appendChild(s);
    });
  }
  return tutorScriptPromise;
}
export function mount_or_update_tutor(el, mood, phase, talking, accent, reduced, eventKey) {
  if (!el) return;
  loadTutorIsland().then(() => {
    const props = { mood, phase, talking, accent, reduced, eventKey };
    if (!el.dataset.tutorMounted) {
      if (window.KayaTutor && window.KayaTutor.mount(el, props)) {
        el.dataset.tutorMounted = "1";
      }
    } else if (window.KayaTutor) {
      window.KayaTutor.update(el, props);
    }
  }).catch(() => {});
}
export function destroy_tutor(el) {
  if (el && window.KayaTutor) {
    window.KayaTutor.destroy(el);
    delete el.dataset.tutorMounted;
  }
}
export function speak_text(text, enabled) {
  try {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (!enabled || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    window.speechSynthesis.speak(u);
  } catch {}
}
"#)]
extern "C" {
    fn mount_or_update_tutor(el: &web_sys::HtmlElement, mood: &str, phase: &str, talking: bool, accent: &str, reduced: bool, event_key: u32);
    fn destroy_tutor(el: &web_sys::HtmlElement);
    fn speak_text(text: &str, enabled: bool);
}

#[component]
pub fn Tutor(
    mood: Signal<String>,
    phase: Signal<String>,
    line: Signal<String>,
    accent: &'static str,
    event_key: Signal<u32>,
) -> impl IntoView {
    let ctx = use_ctx();
    let host_ref = NodeRef::<leptos::html::Div>::new();
    let hidden = move || !ctx.store.get().settings.tutor;
    let read_aloud = move || ctx.store.get().settings.read_aloud;

    Effect::new(move |_| {
        let m = mood.get();
        let p = phase.get();
        let txt = line.get();
        let ek = event_key.get();
        let ra = read_aloud();
        if hidden() { return; }
        let reduced = web_sys::window()
            .and_then(|w| w.match_media("(prefers-reduced-motion: reduce)").ok().flatten())
            .map(|mq| mq.matches())
            .unwrap_or(false);
        if let Some(el) = host_ref.get() {
            mount_or_update_tutor(&el, &m, &p, !txt.is_empty() && p != "rest", accent, reduced, ek);
        }
        speak_text(&txt, ra);
    });

    on_cleanup(move || {
        speak_text("", false);
        if let Some(el) = host_ref.get_untracked() {
            destroy_tutor(&el);
        }
    });

    view! {
        <aside class="tutor-card px-steady" aria-label="Study proctor">
            <div class="row" style="justify-content:space-between;align-items:center">
                <span class="control">{move || ctx.tr("Study proctor")}</span>
                <div class="row">
                    <button type="button" class="btn btn--quiet btn--small" on:click=move |_| {
                        ctx.update_store(|st| st.settings.read_aloud = !st.settings.read_aloud);
                    }>
                        {move || if read_aloud() { ctx.tr("Read aloud: on") } else { ctx.tr("Read aloud: off") }}
                    </button>
                    <button type="button" class="btn btn--quiet btn--small" on:click=move |_| {
                        ctx.update_store(|st| st.settings.tutor = !st.settings.tutor);
                    }>
                        {move || if hidden() { ctx.tr("Show tutor") } else { ctx.tr("Hide tutor") }}
                    </button>
                </div>
            </div>
            {move || (!hidden()).then(|| view! {
                <div node_ref=host_ref class="tutor-stage" aria-hidden="true"></div>
                <p class="small" aria-live="polite">{move || line.get()}</p>
            })}
        </aside>
    }
}
