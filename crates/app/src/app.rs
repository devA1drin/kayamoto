use crate::components::footer::Footer;
use crate::components::masthead::Masthead;
use crate::components::parallax_hero::ParallaxBackdrop;
use crate::pages::{
    analytics::AnalyticsPage,
    bank_handson::{BankPage, HandsOnDetailPage, HandsOnIndexPage},
    community_info::{AboutPage, AccountPage, ExamDayPage, LeaderboardPage, OfflinePage, SourcesPage},
    daily_news::{DailyPage, NewsPage},
    home::HomePage,
    learn::LearnPage,
    notes_print_glossary::{GlossaryPage, NotesIndexPage, PrintIndexPage, PrintSubjectPage},
    practice_mock::{DrillPage, MockPage, PracticePage},
    review_history::{HistoryPage, ReviewPage, ReviewPrintPage},
    rooms::{RoomDetailPage, RoomsHomePage},
    session::SessionPage,
    tracks::TrackPage,
};
use crate::state::AppCtx;
use leptos::prelude::*;
use leptos_router::components::{Route, Router, Routes};
use leptos_router::path;

#[component]
pub fn App() -> impl IntoView {
    let ctx = AppCtx::init();
    provide_context(ctx);

    view! {
        <Router>
            <a class="skip-link" href="#main-content">"Skip to content"</a>
            <ParallaxBackdrop />
            <Masthead />
            <main id="main-content">
                <Routes fallback=|| view! {
                    <div class="page"><h1>"Page not found"</h1><a class="btn" href="/">"Back to study desk"</a></div>
                }>
                    <Route path=path!("/") view=HomePage />
                    <Route path=path!("/tracks/:slug") view=TrackPage />
                    <Route path=path!("/learn/:subject") view=LearnPage />
                    <Route path=path!("/practice") view=PracticePage />
                    <Route path=path!("/mock") view=MockPage />
                    <Route path=path!("/drill") view=DrillPage />
                    <Route path=path!("/session/:id") view=SessionPage />
                    <Route path=path!("/review") view=ReviewPage />
                    <Route path=path!("/review/print") view=ReviewPrintPage />
                    <Route path=path!("/history") view=HistoryPage />
                    <Route path=path!("/analytics") view=AnalyticsPage />
                    <Route path=path!("/rooms") view=RoomsHomePage />
                    <Route path=path!("/rooms/:code") view=RoomDetailPage />
                    <Route path=path!("/bank") view=BankPage />
                    <Route path=path!("/hands-on") view=HandsOnIndexPage />
                    <Route path=path!("/hands-on/:id") view=HandsOnDetailPage />
                    <Route path=path!("/daily") view=DailyPage />
                    <Route path=path!("/news") view=NewsPage />
                    <Route path=path!("/notes") view=NotesIndexPage />
                    <Route path=path!("/print") view=PrintIndexPage />
                    <Route path=path!("/print/:subject") view=PrintSubjectPage />
                    <Route path=path!("/glossary") view=GlossaryPage />
                    <Route path=path!("/leaderboard") view=LeaderboardPage />
                    <Route path=path!("/exam-day") view=ExamDayPage />
                    <Route path=path!("/account") view=AccountPage />
                    <Route path=path!("/sources") view=SourcesPage />
                    <Route path=path!("/about") view=AboutPage />
                    <Route path=path!("/offline") view=OfflinePage />
                </Routes>
            </main>
            <Footer />
        </Router>
    }
}
