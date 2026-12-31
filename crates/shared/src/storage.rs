use crate::content::get_subject;
use crate::generators::resolve_question;
use crate::quiz::Session;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

pub const STORAGE_KEY: &str = "civil-and-code:v1";
pub const MAX_STORED_SESSIONS: usize = 150;
pub const MAX_NOTE_CHARS: usize = 20000;
pub const MAX_HIGHLIGHTS: usize = 50;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LessonNote {
    pub text: String,
    #[serde(default)]
    pub highlights: Vec<String>,
    #[serde(rename = "updatedAt", default)]
    pub updated_at: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CodeDraft {
    pub code: String,
    #[serde(rename = "updatedAt", default)]
    pub updated_at: f64,
    /// Master parity: stdout matched the exercise's sample output on the last run.
    #[serde(default)]
    pub passed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Settings {
    #[serde(default = "default_true")]
    pub tutor: bool,
    #[serde(rename = "readAloud", default)]
    pub read_aloud: bool,
    #[serde(rename = "runnerConsent", default)]
    pub runner_consent: bool,
}

fn default_true() -> bool { true }

impl Default for Settings {
    fn default() -> Self {
        Self { tutor: true, read_aloud: false, runner_consent: false }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct StoredState {
    pub version: u8,
    #[serde(rename = "dailyDays", default)]
    pub daily_days: Vec<String>,
    #[serde(default)]
    pub sessions: Vec<Session>,
    #[serde(default)]
    pub bookmarks: Vec<String>,
    #[serde(rename = "handsOn", default)]
    pub hands_on: HashMap<String, Vec<usize>>,
    #[serde(default)]
    pub settings: Settings,
    #[serde(rename = "codeDrafts", default)]
    pub code_drafts: HashMap<String, CodeDraft>,
    #[serde(default)]
    pub notes: HashMap<String, LessonNote>,
}

impl Default for StoredState {
    fn default() -> Self {
        Self {
            version: 1,
            daily_days: vec![],
            sessions: vec![],
            bookmarks: vec![],
            hands_on: HashMap::new(),
            settings: Settings::default(),
            code_drafts: HashMap::new(),
            notes: HashMap::new(),
        }
    }
}

pub fn scope_key(user_id: Option<&str>) -> String {
    match user_id {
        Some(uid) => format!("civil-and-code:v1:account:{uid}"),
        None => STORAGE_KEY.to_string(),
    }
}

pub fn parse_state(raw: Option<&str>) -> StoredState {
    let Some(text) = raw else { return StoredState::default() };
    let Ok(mut st) = serde_json::from_str::<StoredState>(text) else { return StoredState::default() };
    if st.version != 1 { return StoredState::default(); }
    let mut seen = HashSet::new();
    st.sessions.retain(|s| !s.id.is_empty() && seen.insert(s.id.clone()));
    if st.sessions.len() > MAX_STORED_SESSIONS {
        st.sessions.truncate(MAX_STORED_SESSIONS);
    }
    st.bookmarks.retain(|b| resolve_question(b).is_some());
    st.notes.retain(|k, _| get_subject(k).is_some());
    for note in st.notes.values_mut() {
        if note.text.len() > MAX_NOTE_CHARS {
            note.text.truncate(MAX_NOTE_CHARS);
        }
        note.highlights.truncate(MAX_HIGHLIGHTS);
    }
    st
}

pub fn save_note(state: &mut StoredState, subject: &str, text: Option<String>, highlights: Option<Vec<String>>, now_ms: f64) {
    if get_subject(subject).is_none() { return; }
    let cur = state.notes.get(subject).cloned().unwrap_or(LessonNote { text: String::new(), highlights: vec![], updated_at: 0.0 });
    let mut next_text = text.unwrap_or(cur.text);
    if next_text.len() > MAX_NOTE_CHARS { next_text.truncate(MAX_NOTE_CHARS); }
    let mut next_hl: Vec<String> = highlights.unwrap_or(cur.highlights)
        .into_iter()
        .map(|h| h.split_whitespace().collect::<Vec<_>>().join(" "))
        .filter(|h| h.len() >= 3 && h.len() <= 500)
        .collect();
    let mut seen = HashSet::new();
    next_hl.retain(|h| seen.insert(h.clone()));
    next_hl.truncate(MAX_HIGHLIGHTS);
    if next_text.trim().is_empty() && next_hl.is_empty() {
        state.notes.remove(subject);
    } else {
        state.notes.insert(subject.to_string(), LessonNote { text: next_text, highlights: next_hl, updated_at: now_ms });
    }
}

pub fn mistake_ids(sessions: &[Session]) -> Vec<String> {
    let mut latest: HashMap<String, (f64, bool)> = HashMap::new();
    for s in sessions {
        let Some(at) = s.submitted_at else { continue };
        for (i, qid) in s.question_ids.iter().enumerate() {
            let Some(q) = resolve_question(qid) else { continue };
            let ok = s.answers.get(i).copied().flatten() == Some(q.answer);
            let replace = latest.get(qid).map(|(prev, _)| at >= *prev).unwrap_or(true);
            if replace { latest.insert(qid.clone(), (at, ok)); }
        }
    }
    let mut out: Vec<(f64, String)> = latest.into_iter().filter(|(_, (_, ok))| !ok).map(|(id, (at, _))| (at, id)).collect();
    out.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal).then_with(|| a.1.cmp(&b.1)));
    out.into_iter().map(|(_, id)| id).collect()
}

pub fn merge_progress(a: &StoredState, b: &StoredState) -> StoredState {
    let mut out = StoredState::default();
    let mut days: HashSet<String> = a.daily_days.iter().chain(b.daily_days.iter()).cloned().collect();
    let mut dvec: Vec<String> = days.drain().collect();
    dvec.sort();
    out.daily_days = dvec;

    let mut smap: HashMap<String, Session> = HashMap::new();
    for s in a.sessions.iter().chain(b.sessions.iter()) {
        let replace = match smap.get(&s.id) {
            None => true,
            Some(prev) => {
                let s_sub = s.submitted_at.unwrap_or(0.0);
                let p_sub = prev.submitted_at.unwrap_or(0.0);
                s_sub > p_sub || (s_sub == p_sub && s.answers.iter().flatten().count() >= prev.answers.iter().flatten().count())
            }
        };
        if replace { smap.insert(s.id.clone(), s.clone()); }
    }
    let mut svec: Vec<Session> = smap.into_values().collect();
    svec.sort_by(|x, y| y.started_at.partial_cmp(&x.started_at).unwrap_or(std::cmp::Ordering::Equal));
    svec.truncate(MAX_STORED_SESSIONS);
    out.sessions = svec;

    let mut bset: HashSet<String> = HashSet::new();
    for bk in a.bookmarks.iter().chain(b.bookmarks.iter()) {
        if bset.insert(bk.clone()) { out.bookmarks.push(bk.clone()); }
    }

    out.hands_on = a.hands_on.clone();
    for (k, v) in &b.hands_on {
        let e = out.hands_on.entry(k.clone()).or_default();
        for &idx in v { if !e.contains(&idx) { e.push(idx); } }
        e.sort();
    }

    out.settings = b.settings.clone();
    out.code_drafts = a.code_drafts.clone();
    for (k, v) in &b.code_drafts {
        let replace = out.code_drafts.get(k).map(|p| v.updated_at >= p.updated_at).unwrap_or(true);
        if replace { out.code_drafts.insert(k.clone(), v.clone()); }
    }

    out.notes = a.notes.clone();
    for (k, v) in &b.notes {
        let replace = out.notes.get(k).map(|p| v.updated_at >= p.updated_at).unwrap_or(true);
        if replace { out.notes.insert(k.clone(), v.clone()); }
    }
    out
}

pub fn has_progress(s: &StoredState) -> bool {
    !s.sessions.is_empty() || !s.bookmarks.is_empty() || !s.daily_days.is_empty() || !s.hands_on.is_empty() || !s.notes.is_empty() || !s.code_drafts.is_empty()
}
