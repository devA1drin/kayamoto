use crate::state::use_ctx;
use kayamoto_shared::storage::{save_note, MAX_HIGHLIGHTS, MAX_NOTE_CHARS};
use leptos::prelude::*;
use leptos_router::components::A;
use wasm_bindgen::prelude::*;

#[wasm_bindgen(inline_js = r#"
export function paint_lesson_highlights(subject, passages) {
  try {
    if (!window.CSS || !CSS.highlights || !window.Highlight) return;
    const root = document.querySelector(`[data-note-scope="${subject}"]`);
    if (!root || !passages || !passages.length) { CSS.highlights.delete("kaya-note"); return; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => n.parentElement?.closest("[data-notes-panel],.term-tip") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const map = []; let text = "";
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      for (let i = 0; i < n.data.length; i++) {
        const ch = /\s/.test(n.data[i]) ? " " : n.data[i];
        if (ch === " " && (text.endsWith(" ") || !text.length)) continue;
        text += ch; map.push({ node: n, offset: i });
      }
    }
    const ranges = [];
    for (const p of passages) {
      let from = 0;
      for (let at = text.indexOf(p, from); at !== -1 && ranges.length < 200; at = text.indexOf(p, from)) {
        const a = map[at], b = map[at + p.length - 1];
        const r = document.createRange();
        r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset + 1);
        ranges.push(r);
        from = at + p.length;
      }
    }
    CSS.highlights.set("kaya-note", new window.Highlight(...ranges));
  } catch {}
}

export function clear_lesson_highlights() {
  try { if (window.CSS && CSS.highlights) CSS.highlights.delete("kaya-note"); } catch {}
}

export function get_selected_lesson_text(subject) {
  try {
    const sel = window.getSelection();
    const scope = document.querySelector(`[data-note-scope="${subject}"]`);
    if (!sel || !scope || !sel.rangeCount || sel.isCollapsed) return "";
    const node = sel.getRangeAt(0).commonAncestorContainer;
    if (!scope.contains(node) || scope.querySelector("[data-notes-panel]")?.contains(node)) return "";
    return sel.toString().replace(/\s+/g, " ").trim();
  } catch { return ""; }
}
"#)]
extern "C" {
    fn paint_lesson_highlights(subject: &str, passages: &js_sys::Array);
    fn clear_lesson_highlights();
    fn get_selected_lesson_text(subject: &str) -> String;
}

#[component]
pub fn LessonNotes(subject: String, title: String) -> impl IntoView {
    let ctx = use_ctx();
    let status = RwSignal::new(String::new());
    let sub_c = subject.clone();

    let note_text = move || ctx.store.get().notes.get(&sub_c).map(|n| n.text.clone()).unwrap_or_default();
    let sub_h = subject.clone();
    let sub_h_sv = StoredValue::new(sub_h);
    let highlights = move || ctx.store.get().notes.get(&sub_h_sv.get_value()).map(|n| n.highlights.clone()).unwrap_or_default();

    let sub_eff = subject.clone();
    Effect::new(move |_| {
        let hs = highlights();
        let arr = js_sys::Array::new();
        for h in &hs { arr.push(&JsValue::from_str(h)); }
        paint_lesson_highlights(&sub_eff, &arr);
    });

    on_cleanup(|| clear_lesson_highlights());

    let sub_type = subject.clone();
    let on_input = move |ev: web_sys::Event| {
        let val = event_target_value(&ev);
        let s = sub_type.clone();
        ctx.update_store(|st| save_note(st, &s, Some(val), None, js_sys::Date::now()));
        status.set("Saved on this device. Signed-in notes sync to your private account.".into());
    };

    let sub_hl = subject.clone();
    let add_highlight = move |_| {
        let picked = get_selected_lesson_text(&sub_hl);
        if picked.is_empty() {
            status.set("Select a passage in the lesson text first, then press Highlight selection.".into());
            return;
        }
        if picked.len() < 3 || picked.len() > 500 {
            status.set("Highlights must be 3–500 characters.".into());
            return;
        }
        let mut cur = ctx.store.get_untracked().notes.get(&sub_hl).map(|n| n.highlights.clone()).unwrap_or_default();
        if cur.len() >= MAX_HIGHLIGHTS {
            status.set("You have reached 50 highlights for this lesson. Remove one first.".into());
            return;
        }
        cur.push(picked);
        let s = sub_hl.clone();
        ctx.update_store(|st| save_note(st, &s, None, Some(cur), js_sys::Date::now()));
        status.set("Highlight saved.".into());
    };

    let sub_rm = subject.clone();

    view! {
        <section class="notes-panel no-print-controls px-steady" data-notes-panel="">
            <div class="row" style="justify-content:space-between;align-items:center">
                <h2>{move || ctx.tr("My lesson notes")}" — "{title}</h2>
                <A href="/notes" attr:class="btn btn--quiet btn--small">{move || ctx.tr("All my notes")}</A>
            </div>
            <p class="small muted">{move || ctx.tr("Private to you. Saved in this browser and, when signed in, synced to your account. Select lesson text and press Highlight selection to mark it.")}</p>
            <textarea
                class="notes-text"
                rows="5"
                maxlength=MAX_NOTE_CHARS.to_string()
                prop:value=note_text
                on:input=on_input
                placeholder=move || ctx.tr("Write formulas, reminders or questions to ask…")
            />
            <div class="row" style="margin-top:8px">
                <button type="button" class="btn btn--small" on:mousedown=move |e| e.prevent_default() on:click=add_highlight>
                    {move || ctx.tr("Highlight selection")}
                </button>
                <span class="small muted" role="status">{move || ctx.tr(&status.get())}</span>
            </div>
            {move || {
                let hs = highlights();
                let s_rm = sub_rm.clone();
                (!hs.is_empty()).then(|| view! {
                    <ul class="notes-highlights" aria-label="Highlighted passages">
                        {hs.into_iter().map(|h| {
                            let h_rm = h.clone();
                            let s2 = s_rm.clone();
                            view! {
                                <li>
                                    <mark>{h.clone()}</mark>" "
                                    <button type="button" class="btn btn--quiet btn--small" on:click=move |_| {
                                        let mut cur = ctx.store.get_untracked().notes.get(&s2).map(|n| n.highlights.clone()).unwrap_or_default();
                                        cur.retain(|x| x != &h_rm);
                                        let s3 = s2.clone();
                                        ctx.update_store(|st| save_note(st, &s3, None, Some(cur), js_sys::Date::now()));
                                    }>{move || ctx.tr("Remove")}</button>
                                </li>
                            }
                        }).collect_view()}
                    </ul>
                })
            }}
        </section>
    }
}
