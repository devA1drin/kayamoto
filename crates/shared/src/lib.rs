pub mod analytics;
pub mod auth_paths;
pub mod content;
pub mod features;
pub mod generators;
pub mod glossary;
pub mod news;
pub mod quiz;
pub mod rng;
pub mod srs;
pub mod storage;

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn verified_content_counts_match() {
        assert_eq!(content::questions().len(), 283);
        assert_eq!(content::lessons().len(), 15);
        assert_eq!(content::handson_data().areas.len(), 7);
        assert_eq!(content::handson_data().tasks.len(), 16);
        assert_eq!(content::handson_solutions().len(), 16);
        assert_eq!(content::glossary().len(), 40);
        assert_eq!(content::sources_data().sources.len(), 7);
        assert_eq!(content::subjects().len(), 15);
        assert_eq!(content::tracks().len(), 3);
        assert!(content::translations().len() >= 950);
    }

    #[test]
    fn mocks_match_official_counts_and_times() {
        assert_eq!(quiz::select_mock_questions("cse-pro", 42).len(), 150);
        assert_eq!(quiz::mock_time_sec("cse-pro"), 190 * 60);
        assert_eq!(quiz::select_mock_questions("cse-sub", 42).len(), 145);
        assert_eq!(quiz::mock_time_sec("cse-sub"), 160 * 60);
    }

    #[test]
    fn generated_numerical_questions_resolve() {
        let set = generators::generate_set(1234, 16);
        assert_eq!(set.len(), 16);
        for q in &set {
            assert_eq!(q.choices.len(), 4);
            assert!(q.answer < 4);
            assert_eq!(generators::resolve_question(&q.id).unwrap().prompt, q.prompt);
        }
    }

    #[test]
    fn daily_question_is_deterministic_and_streak_works() {
        let q1 = features::daily_question("2026-12-31");
        let q2 = features::daily_question("2026-12-31");
        assert_eq!(q1.id, q2.id);
        let streak = features::daily_streak(&[], "2026-12-31", &["2026-12-29".into(), "2026-12-30".into(), "2026-12-31".into()]);
        assert_eq!(streak, 3);
    }

    #[test]
    fn srs_ladder_1_3_7_21_and_miss_resets() {
        let q = &content::questions()[0];
        let at = |d: &str| chrono::DateTime::parse_from_rfc3339(&format!("{d}T02:00:00Z")).unwrap().timestamp_millis() as f64;
        let mk = |id: &str, d: &str, ok: bool| {
            let mut s = quiz::create_session(id.into(), id.into(), "mixed".into(), vec![q.subject.clone()], vec![q.id.clone()], 1, at(d) - 60000.0, None, None, None, false);
            s.answers = vec![Some(if ok { q.answer } else { (q.answer + 1) % q.choices.len() })];
            s.submitted_at = Some(at(d));
            s
        };
        let sessions = vec![
            mk("s1", "2026-12-01", false), // due 2026-12-02 (stage 0)
            mk("s2", "2026-12-02", true),  // stage 1, due +3 = 2026-12-05
            mk("s3", "2026-12-05", true),  // stage 2, due +7 = 2026-12-12
            mk("s4", "2026-12-12", true),  // stage 3, due +21 = 2027-01-02
        ];
        let sched = srs::srs_schedule(&sessions, &[]);
        assert_eq!(sched.len(), 1);
        assert_eq!(sched[0].stage, 3);
        assert_eq!(sched[0].due_day.as_deref(), Some("2027-01-02"));
    }

    #[test]
    fn glossary_links_first_occurrence_whole_word() {
        let mut used = HashSet::new();
        let pieces = glossary::glossary_split("Percent change uses percent values.", &mut used, &["numerical"]);
        assert_eq!(pieces.iter().filter(|p| matches!(p, glossary::GlossaryPiece::Term { .. })).count(), 1);
    }

    #[test]
    fn auth_paths_and_room_codes() {
        assert!(auth_paths::needs_auth("/analytics"));
        assert!(auth_paths::needs_auth("/rooms/ABC234"));
        assert!(!auth_paths::needs_auth("/glossary"));
        assert!(!auth_paths::needs_auth("/print/verbal-en"));
        assert!(auth_paths::is_valid_room_code("QARM42"));
        assert!(!auth_paths::is_valid_room_code("BAD10O"));
        assert!(auth_paths::auth_service_unreachable("AuthRetryableFetchError: fetch failed"));
    }
}
