use crate::content::{questions, Question};
use crate::generators::resolve_question;
use crate::quiz::Session;
use chrono::{DateTime, Duration, FixedOffset, NaiveDate};
use std::collections::{HashMap, HashSet};

pub fn manila_day_from_ms(epoch_ms: f64) -> String {
    let secs = (epoch_ms / 1000.0).floor() as i64;
    let offset = FixedOffset::east_opt(8 * 3600).unwrap();
    DateTime::from_timestamp(secs, 0)
        .map(|dt| dt.with_timezone(&offset).format("%Y-%m-%d").to_string())
        .unwrap_or_else(|| "2026-12-31".into())
}

pub fn add_days(day: &str, days: i64) -> String {
    NaiveDate::parse_from_str(day, "%Y-%m-%d")
        .map(|d| (d + Duration::days(days)).format("%Y-%m-%d").to_string())
        .unwrap_or_else(|_| day.to_string())
}

/// Deterministic daily question using the exact FNV-1a 32-bit hash from the original app.
pub fn daily_question(day: &str) -> &'static Question {
    let mut n: u32 = 2166136261;
    for b in day.encode_utf16() {
        n = (n ^ (b as u32)).wrapping_mul(16777619);
    }
    let mut sorted: Vec<&'static Question> = questions().iter().collect();
    sorted.sort_by(|a, b| a.id.cmp(&b.id));
    sorted[(n as usize) % sorted.len()]
}

pub fn daily_streak(sessions: &[Session], today: &str, completed_days: &[String]) -> usize {
    let mut days: HashSet<String> = completed_days.iter().cloned().collect();
    for s in sessions {
        if let Some(d) = s.id.strip_prefix("daily:") {
            if s.submitted_at.is_some() && s.answers.first().copied().flatten().is_some() {
                days.insert(d.to_string());
            }
        }
    }
    let mut day = today.to_string();
    if !days.contains(&day) {
        day = add_days(&day, -1);
    }
    let mut streak = 0usize;
    while days.contains(&day) {
        streak += 1;
        day = add_days(&day, -1);
    }
    streak
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WeakTopic {
    pub subject: String,
    pub skill: String,
    pub correct: usize,
    pub total: usize,
}

pub fn weak_topics(sessions: &[Session]) -> Vec<WeakTopic> {
    let mut groups: HashMap<String, WeakTopic> = HashMap::new();
    for s in sessions.iter().filter(|s| s.submitted_at.is_some() && !s.id.starts_with("daily:")) {
        for (i, qid) in s.question_ids.iter().enumerate() {
            let Some(q) = resolve_question(qid) else { continue };
            let key = format!("{}:{}", q.subject, q.skill);
            let e = groups.entry(key).or_insert(WeakTopic {
                subject: q.subject.clone(),
                skill: q.skill.clone(),
                correct: 0,
                total: 0,
            });
            e.total += 1;
            if s.answers.get(i).copied().flatten() == Some(q.answer) {
                e.correct += 1;
            }
        }
    }
    let mut list: Vec<WeakTopic> = groups.into_values().collect();
    list.sort_by(|a, b| {
        let ra = (a.correct as f64) / (a.total.max(1) as f64);
        let rb = (b.correct as f64) / (b.total.max(1) as f64);
        ra.partial_cmp(&rb)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| b.total.cmp(&a.total))
            .then_with(|| a.subject.cmp(&b.subject))
    });
    list
}

pub fn weak_question_ids(sessions: &[Session], count: usize) -> Vec<String> {
    let weak = weak_topics(sessions);
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for w in weak {
        for q in questions().iter().filter(|q| q.subject == w.subject && q.skill == w.skill) {
            if seen.insert(q.id.clone()) {
                out.push(q.id.clone());
                if out.len() >= count { return out; }
            }
        }
    }
    out
}

pub fn clean_display_name(name: &str) -> bool {
    let trimmed = name.trim();
    if trimmed.len() < 3 || trimmed.len() > 40 { return false; }
    let plain: String = trimmed.to_lowercase().chars().filter_map(|c| {
        let mapped = match c {
            '0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a', '5' => 's', '7' => 't',
            _ => c,
        };
        if mapped.is_ascii_alphanumeric() { Some(mapped) } else { None }
    }).collect();
    const BAD: [&str; 9] = ["fuck", "shit", "bitch", "putangina", "tangina", "gago", "pakyu", "ulol", "puta"];
    !BAD.iter().any(|w| plain.contains(w))
}

pub fn valid_username(value: &str) -> bool {
    let len = value.len();
    len >= 3 && len <= 20
        && value.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.')
        && clean_display_name(value)
}

pub fn normalize_org(value: &str) -> String {
    value.split_whitespace().collect::<Vec<_>>().join(" ").to_lowercase()
}
