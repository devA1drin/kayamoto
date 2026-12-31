use crate::features::{add_days, manila_day_from_ms};
use crate::generators::resolve_question;
use crate::quiz::Session;
use std::collections::{HashMap, HashSet};

pub const SRS_INTERVALS: [i64; 4] = [1, 3, 7, 21];
pub const MASTERED_STAGE: usize = 4;

#[derive(Debug, Clone, PartialEq)]
pub struct SrsItem {
    pub id: String,
    pub stage: usize,
    pub due_day: Option<String>,
    pub last_at: Option<f64>,
    pub reason: &'static str,
}

pub fn srs_schedule(sessions: &[Session], bookmarks: &[String]) -> Vec<SrsItem> {
    let mut events: HashMap<String, Vec<(f64, bool)>> = HashMap::new();
    for s in sessions {
        let Some(at) = s.submitted_at else { continue };
        for (i, qid) in s.question_ids.iter().enumerate() {
            let Some(q) = resolve_question(qid) else { continue };
            let ok = s.answers.get(i).copied().flatten() == Some(q.answer);
            events.entry(qid.clone()).or_default().push((at, ok));
        }
    }
    let mut ids: HashSet<String> = events.keys().cloned().collect();
    for b in bookmarks {
        if resolve_question(b).is_some() { ids.insert(b.clone()); }
    }
    let mut items = Vec::new();
    for id in ids {
        let mut list = events.remove(&id).unwrap_or_default();
        list.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
        let bookmarked = bookmarks.iter().any(|b| b == &id);
        let (mut in_scope, mut stage, mut last_at, mut due, mut missed) = (false, 0usize, None::<f64>, None::<String>, false);
        for (at, correct) in list {
            let day = manila_day_from_ms(at);
            if !correct {
                in_scope = true; missed = true; stage = 0; last_at = Some(at);
                due = Some(add_days(&day, SRS_INTERVALS[0]));
                continue;
            }
            if !in_scope { last_at = Some(at); continue; }
            if stage < MASTERED_STAGE {
                if let Some(ref d) = due {
                    if day.as_str() >= d.as_str() {
                        stage += 1;
                        last_at = Some(at);
                        due = if stage >= MASTERED_STAGE { None } else { Some(add_days(&day, SRS_INTERVALS[stage])) };
                    }
                }
            }
        }
        if !in_scope && bookmarked {
            in_scope = true;
            stage = 0;
            due = Some(last_at.map(manila_day_from_ms).unwrap_or_else(|| "0000-00-00".into()));
        }
        if !in_scope { continue; }
        items.push(SrsItem { id, stage, due_day: due, last_at, reason: if missed { "missed" } else { "bookmarked" } });
    }
    items.sort_by(|a, b| {
        let da = a.due_day.as_deref().unwrap_or("9999");
        let db = b.due_day.as_deref().unwrap_or("9999");
        da.cmp(db).then_with(|| a.stage.cmp(&b.stage)).then_with(|| a.id.cmp(&b.id))
    });
    items
}

pub fn due_items(items: &[SrsItem], today: &str) -> Vec<SrsItem> {
    items.iter().filter(|i| i.due_day.as_deref().map(|d| d <= today).unwrap_or(false)).cloned().collect()
}

pub fn upcoming_counts(items: &[SrsItem], today: &str, days: usize) -> Vec<usize> {
    let mut counts = vec![0usize; days];
    for i in items {
        let Some(ref d) = i.due_day else { continue };
        if d.as_str() <= today {
            if !counts.is_empty() { counts[0] += 1; }
            continue;
        }
        for k in 1..days {
            if d == &add_days(today, k as i64) { counts[k] += 1; }
        }
    }
    counts
}
