mod app;
mod components;
mod pages;
mod parallax;
mod state;
mod supabase;

use app::App;
use leptos::prelude::*;

fn main() {
    console_error_panic_hook::set_once();
    parallax::install_parallax_engine();
    if let Some(nav) = web_sys::window().map(|w| w.navigator()) {
        let sw = nav.service_worker();
        let _ = sw.register("/sw.js");
    }
    mount_to_body(App);
}
