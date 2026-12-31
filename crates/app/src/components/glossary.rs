use crate::state::use_ctx;
use kayamoto_shared::content::glossary_by_id;
use kayamoto_shared::glossary::{glossary_split, GlossaryPiece};
use leptos::prelude::*;
use std::collections::HashSet;

#[component]
pub fn Term(id: String, text: String) -> impl IntoView {
    let ctx = use_ctx();
    let open = RwSignal::new(false);
    let hushed = RwSignal::new(false);
    let term = glossary_by_id(&id);
    let tip_id = format!("tip-{id}-{}", (js_sys::Math::random() * 1e6) as u32);

    view! {
        {match term {
            None => view! { <span>{text}</span> }.into_any(),
            Some(g) => view! {
                <span
                    class="term"
                    data-open=move || open.get().then_some("")
                    data-hushed=move || hushed.get().then_some("")
                    on:pointerleave=move |_| hushed.set(false)
                    on:keydown=move |e: web_sys::KeyboardEvent| {
                        if e.key() == "Escape" { open.set(false); hushed.set(true); }
                    }
                >
                    <button
                        type="button"
                        class="term-btn"
                        aria-expanded=move || if open.get() { "true" } else { "false" }
                        aria-describedby=tip_id.clone()
                        on:click=move |_| { hushed.set(false); open.update(|v| *v = !*v); }
                    >
                        {text}
                    </button>
                    <span role="tooltip" id=tip_id class="term-tip">
                        <strong>{g.term.clone()}</strong>" "
                        {move || if ctx.lang.get() == "fil" { g.fil.clone() } else { g.en.clone() }}
                        <span class="term-alt">
                            {move || if ctx.lang.get() == "fil" { g.en.clone() } else { g.fil.clone() }}
                        </span>
                    </span>
                </span>
            }.into_any()
        }}
    }
}

#[component]
pub fn Glossed(text: String, areas: Vec<&'static str>) -> impl IntoView {
    let mut used = HashSet::new();
    let pieces = glossary_split(&text, &mut used, &areas);
    view! {
        <>
            {pieces.into_iter().map(|p| match p {
                GlossaryPiece::Plain(s) => view! { <>{s}</> }.into_any(),
                GlossaryPiece::Term { text, id } => view! { <Term id=id text=text /> }.into_any(),
            }).collect_view()}
        </>
    }
}
