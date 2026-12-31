use leptos::prelude::*;

/// Global 3-layer fixed architectural parallax backdrop.
/// Moves purely via GPU translate3d driven by --scroll-y; freezes cleanly when parallax is off.
#[component]
pub fn ParallaxBackdrop() -> impl IntoView {
    view! {
        <div class="px-backdrop" aria-hidden="true">
            <div class="px-layer px-layer--deep">
                <div class="px-orb px-orb--1"></div>
                <div class="px-orb px-orb--2"></div>
                <div class="px-ring px-ring--a"></div>
            </div>
            <div class="px-layer px-layer--mid">
                <div class="px-orb px-orb--3"></div>
                <div class="px-ring px-ring--b"></div>
                <div class="px-prism px-prism--1"></div>
            </div>
            <div class="px-layer px-layer--near">
                <div class="px-prism px-prism--2"></div>
                <div class="px-prism px-prism--3"></div>
            </div>
        </div>
    }
}

/// Bold layered hero stage: background depth watermark & frosted prism move with scroll,
/// while the foreground title, copy and metadata stay crisp and steady.
#[component]
pub fn ParallaxHero(
    form_code: &'static str,
    kicker: &'static str,
    title: String,
    lead: String,
    watermark: &'static str,
    #[prop(optional)] track: Option<&'static str>,
    #[prop(optional)] side: Option<AnyView>,
) -> impl IntoView {
    let has_side = side.is_some();
    view! {
        <section class="px-hero" data-track=track>
            <span class="px-hero-depth" aria-hidden="true">{watermark}</span>
            <div class="px-hero-prism" aria-hidden="true"></div>
            <div class=if has_side { "px-hero-content" } else { "px-hero-content px-hero-content--single" }>
                <div class="px-steady">
                    <p class="control">{form_code}" · "{kicker}</p>
                    <h1>{title}</h1>
                    <p class="px-hero-lead">{lead}</p>
                </div>
                {side.map(|s| view! { <div class="px-steady">{s}</div> })}
            </div>
        </section>
    }
}

/// Architectural parallax divider band between major sections.
#[component]
pub fn ParallaxBand(
    label: String,
    #[prop(optional)] right: Option<AnyView>,
) -> impl IntoView {
    view! {
        <div class="px-band">
            <div class="px-band-art" aria-hidden="true"></div>
            <span class="control">{label}</span>
            {right}
        </div>
    }
}
