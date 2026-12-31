use crate::content::{get_subject, get_track, questions, sources_data, Question};
use crate::generators::{generate_set, resolve_question};
use crate::rng::Rng;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

pub const MAX_SESSION: usize = 150;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Session {
    pub id: String,
    pub label: String,
    pub track: String,
    pub subjects: Vec<String>,
    #[serde(rename = "questionIds")]
    pub question_ids: Vec<String>,
    pub order: Vec<Vec<usize>>,
    pub answers: Vec<Option<usize>>,
    pub flagged: Vec<bool>,
    pub current: usize,
    #[serde(rename = "startedAt")]
    pub started_at: f64,
    #[serde(rename = "timeLimitSec")]
    pub time_limit_sec: Option<u64>,
    #[serde(rename = "submittedAt")]
    pub submitted_at: Option<f64>,
    pub seed: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub kind: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub room: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mode: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub checked: Option<Vec<bool>>,
}

pub fn questions_for_track(track: &str, subject_ids: &[String]) -> Vec<&'static Question> {
    let sub_set: HashSet<&str> = if subject_ids.is_empty() {
        get_track(track).map(|t| t.subjects.iter().map(|s| s.as_str()).collect()).unwrap_or_default()
    } else {
        subject_ids.iter().map(|s| s.as_str()).collect()
    };
    questions().iter().filter(|q| {
        sub_set.contains(q.subject.as_str())
            && get_subject(&q.subject).map(|s| s.tracks.iter().any(|t| t == track)).unwrap_or(false)
    }).collect()
}

pub fn select_questions(track: &str, subjects: &[String], count: usize, seed: u32, include_generated: bool) -> Vec<String> {
    let mut rng = Rng::new(seed);
    let subs: Vec<String> = if subjects.is_empty() {
        get_track(track).map(|t| t.subjects.clone()).unwrap_or_default()
    } else {
        subjects.to_vec()
    };
    let mut pools: HashMap<String, Vec<String>> = HashMap::new();
    let mut keys: Vec<String> = Vec::new();
    for s in &subs {
        let Some(sub) = get_subject(s) else { continue };
        if !sub.tracks.iter().any(|t| t == track) { continue; }
        let mut ids: Vec<String> = questions_for_track(track, std::slice::from_ref(s)).into_iter().map(|q| q.id.clone()).collect();
        if s == "numerical" && include_generated {
            ids.extend(generate_set(seed, MAX_SESSION).into_iter().map(|q| q.id));
        }
        if !ids.is_empty() {
            pools.insert(s.clone(), rng.shuffle(&ids));
            keys.push(s.clone());
        }
    }
    let order = rng.shuffle(&keys);
    let mut picked = Vec::new();
    let target = count.min(MAX_SESSION);
    while picked.len() < target {
        let mut progressed = false;
        for s in &order {
            if let Some(pool) = pools.get_mut(s) {
                if let Some(id) = pool.pop() {
                    if picked.len() < target {
                        picked.push(id);
                        progressed = true;
                    }
                }
            }
        }
        if !progressed { break; }
    }
    rng.shuffle(&picked)
}

pub fn mock_blueprint(track: &str) -> Vec<(&'static str, usize)> {
    match track {
        "cse-pro" => vec![
            ("verbal-en", 30), ("verbal-fil", 25), ("numerical", 30),
            ("analytical", 30), ("general-info", 35),
        ],
        "cse-sub" => vec![
            ("verbal-en", 30), ("verbal-fil", 25), ("numerical", 30),
            ("clerical", 30), ("general-info", 30),
        ],
        _ => vec![],
    }
}

pub fn mock_time_sec(track: &str) -> u64 {
    sources_data().cse_format.level(track).map(|l| (l.time_limit_minutes as u64) * 60).unwrap_or(3600)
}

pub fn select_mock_questions(track: &str, seed: u32) -> Vec<String> {
    // Master parity: exactly the blueprint count per subject, hand-written items only
    // (no generated drills), no repeats. Items are grouped by part in blueprint order,
    // and items that share a passage or code/table stay together.
    let mut rng = Rng::new(seed);
    let mut out = Vec::new();
    for (sub, need) in mock_blueprint(track) {
        let pool = questions_for_track(track, &[sub.to_string()]);
        let shuffled = rng.shuffle(&pool);
        let picked: Vec<&Question> = shuffled.into_iter().take(need).collect();
        let key = |q: &Question| -> String {
            q.passage.clone().or_else(|| q.code.clone()).unwrap_or_else(|| q.id.clone())
        };
        let mut first_seen: HashMap<String, usize> = HashMap::new();
        for (i, q) in picked.iter().enumerate() {
            first_seen.entry(key(q)).or_insert(i);
        }
        let mut ordered: Vec<(usize, &Question)> = picked.iter().enumerate().map(|(i, q)| (i, *q)).collect();
        ordered.sort_by_key(|(i, q)| (first_seen[&key(q)], *i));
        out.extend(ordered.into_iter().map(|(_, q)| q.id.clone()));
    }
    out
}

/// Master `choice-order.ts`: choices that refer to their position ("(A) …", "None of these",
/// "No error", "Cannot be determined") must stay in printed order; all others are shuffled.
pub fn keeps_order(choices: &[String]) -> bool {
    const PREFIXES: [&str; 8] = [
        "none of", "no error", "walang mali", "all of the", "both ", "cannot be determined", "hindi binanggit", "",
    ];
    choices.iter().any(|c| {
        let t = c.trim().to_lowercase();
        let b = t.as_bytes();
        let lettered = b.len() >= 3 && b[0] == b'(' && (b'a'..=b'e').contains(&b[1]) && b[2] == b')';
        lettered || PREFIXES[..7].iter().any(|p| t.starts_with(p))
    })
}

pub fn choice_order(q: &Question, rng: &mut Rng) -> Vec<usize> {
    let idxs: Vec<usize> = (0..q.choices.len()).collect();
    if keeps_order(&q.choices) || crate::generators::is_generated_id(&q.id) { idxs } else { rng.shuffle(&idxs) }
}

pub fn create_session(
    id: String,
    label: String,
    track: String,
    subjects: Vec<String>,
    question_ids: Vec<String>,
    seed: u32,
    now_ms: f64,
    time_limit_sec: Option<u64>,
    kind: Option<String>,
    room: Option<String>,
    study: bool,
) -> Session {
    let mut rng = Rng::new(seed ^ 0x51ed27);
    let mut seen = HashSet::new();
    let mut ids = Vec::new();
    let mut order = Vec::new();
    for qid in question_ids {
        if seen.insert(qid.clone()) {
            if let Some(q) = resolve_question(&qid) {
                order.push(choice_order(&q, &mut rng));
                ids.push(qid);
            }
        }
    }
    let n = ids.len();
    let is_mock = kind.as_deref() == Some("mock");
    let (mode, checked) = if study && !is_mock {
        (Some("study".to_string()), Some(vec![false; n]))
    } else {
        (None, None)
    };
    Session {
        id, label, track, subjects, question_ids: ids, order,
        answers: vec![None; n],
        flagged: vec![false; n],
        current: 0,
        started_at: now_ms,
        time_limit_sec,
        submitted_at: None,
        seed,
        kind,
        room,
        mode,
        checked,
    }
}

#[derive(Debug, Clone, Default)]
pub struct Score {
    pub correct: usize,
    pub total: usize,
    pub pct: usize,
    pub by_subject: Vec<(String, usize, usize)>,
}

pub fn score_session(s: &Session) -> Score {
    let mut correct = 0usize;
    let mut total = 0usize;
    let mut map: HashMap<String, (usize, usize)> = HashMap::new();
    for (i, qid) in s.question_ids.iter().enumerate() {
        let Some(q) = resolve_question(qid) else { continue };
        total += 1;
        let ok = s.answers.get(i).copied().flatten() == Some(q.answer);
        if ok { correct += 1; }
        let e = map.entry(q.subject).or_insert((0, 0));
        if ok { e.0 += 1; }
        e.1 += 1;
    }
    let mut by_subject: Vec<(String, usize, usize)> = map.into_iter().map(|(k, (c, t))| (k, c, t)).collect();
    by_subject.sort_by(|a, b| a.0.cmp(&b.0));
    let pct = if total > 0 { ((100 * correct) as f64 / (total as f64)).round() as usize } else { 0 };
    Score { correct, total, pct, by_subject }
}

pub fn official_pace_sec(track: &str) -> Option<u64> {
    sources_data().cse_format.level(track).map(|l| ((l.time_limit_minutes * 60) as f64 / l.test_proper as f64).round() as u64)
}
