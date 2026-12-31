use std::cell::Cell;
use std::rc::Rc;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

/// Installs a single passive scroll listener coalesced via requestAnimationFrame.
/// Updates only `--scroll-y` and `--px-hero-y` CSS custom properties so transforms
/// stay on the GPU compositor with zero layout thrash. Automatically halts when
/// `data-parallax="off"` or `prefers-reduced-motion: reduce`.
pub fn install_parallax_engine() {
    let Some(win) = web_sys::window() else { return };
    let ticking = Rc::new(Cell::new(false));
    let win_c = win.clone();
    let tick_c = ticking.clone();

    let on_scroll = Closure::<dyn FnMut()>::new(move || {
        if tick_c.get() { return; }
        let Some(doc) = win_c.document() else { return };
        let Some(root) = doc.document_element().and_then(|e| e.dyn_into::<web_sys::HtmlElement>().ok()) else { return };
        if root.dataset().get("parallax").as_deref() == Some("off") { return; }
        if let Ok(Some(mq)) = win_c.match_media("(prefers-reduced-motion: reduce)") {
            if mq.matches() { return; }
        }
        tick_c.set(true);
        let win_raf = win_c.clone();
        let tick_raf = tick_c.clone();
        let raf_cb = Closure::once_into_js(move || {
            let y = win_raf.scroll_y().unwrap_or(0.0).max(0.0);
            if let Some(el) = win_raf.document().and_then(|d| d.document_element()).and_then(|e| e.dyn_into::<web_sys::HtmlElement>().ok()) {
                let style = el.style();
                let clamped_hero = y.min(600.0);
                let _ = style.set_property("--scroll-y", &format!("{y:.1}px"));
                let _ = style.set_property("--px-hero-y", &format!("{clamped_hero:.1}px"));
            }
            tick_raf.set(false);
        });
        let _ = win_c.request_animation_frame(raf_cb.as_ref().unchecked_ref());
    });

    let opts = web_sys::AddEventListenerOptions::new();
    opts.set_passive(true);
    let _ = win.add_event_listener_with_callback_and_add_event_listener_options(
        "scroll",
        on_scroll.as_ref().unchecked_ref(),
        &opts,
    );
    on_scroll.forget();
}
