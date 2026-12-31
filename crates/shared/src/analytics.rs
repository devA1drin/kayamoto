use crate::generators::resolve_question;
use crate::quiz::{official_pace_sec, score_session, Session};
use std::collections::HashMap;

#[derive(Debug, Clone)]
pub struct TrendPoint {
    pub at: f64,
    pub correct: usize,
    pub total: usize,
    pub pct: usize,
}

#[derive(Debug, Clone)]
pub struct SubjectTrend {
    pub subject: String,
    pub points: Vec<TrendPoint>,
    pub overall_pct: usize,
    pub recent_pct: usize,
    pub total: usize,
}

fn submitted(sessions: &[Session]) -> Vec<&Session> {
    let mut list: Vec<&Session> = sessions.iter()
        .filter(|s| s.submitted_at.is_some() && !s.id.starts_with("daily:"))
        .collect();
    list.sort_by(|a, b| a.submitted_at.unwrap_or(0.0).partial_cmp(&b.submitted_at.unwrap_or(0.0)).unwrap_or(std::cmp::Ordering::Equal));
    list
}

pub fn subject_trends(sessions: &[Session], max_points: usize) -> Vec<SubjectTrend> {
    let mut by: HashMap<String, Vec<TrendPoint>> = HashMap::new();
    for s in submitted(sessions) {
        let at = s.submitted_at.unwrap_or(0.0);
        let mut per: HashMap<String, (usize, usize)> = HashMap::new();
        for (i, qid) in s.question_ids.iter().enumerate() {
            let Some(q) = resolve_question(qid) else { continue };
            let e = per.entry(q.subject).or_insert((0, 0));
            e.1 += 1;
            if s.answers.get(i).copied().flatten() == Some(q.answer) { e.0 += 1; }
        }
        for (sub, (c, t)) in per {
            by.entry(sub).or_default().push(TrendPoint {
                at, correct: c, total: t,
                pct: ((100 * c) as f64 / (t.max(1) as f64)).round() as usize,
            });
        }
    }
    let mut out: Vec<SubjectTrend> = by.into_iter().map(|(subject, all)| {
        let start = all.len().saturating_sub(max_points);
        let points = all[start..].to_vec();
        let (oc, ot) = all.iter().fold((0, 0), |(c, t), p| (c + p.correct, t + p.total));
        let rstart = all.len().saturating_sub(3);
        let (rc, rt) = all[rstart..].iter().fold((0, 0), |(c, t), p| (c + p.correct, t + p.total));
        SubjectTrend {
            subject, points,
            overall_pct: ((100 * oc) as f64 / (ot.max(1) as f64)).round() as usize,
            recent_pct: ((100 * rc) as f64 / (rt.max(1) as f64)).round() as usize,
            total: ot,
        }
    }).collect();
    out.sort_by(|a, b| a.recent_pct.cmp(&b.recent_pct).then_with(|| b.total.cmp(&a.total)));
    out
}

#[derive(Debug, Clone)]
pub struct PacePoint {
    pub id: String,
    pub label: String,
    pub at: f64,
    pub sec_per_item: u64,
    pub official_sec: Option<u64>,
    pub timed: bool,
}

pub fn pace_history(sessions: &[Session], max_points: usize) -> Vec<PacePoint> {
    let mut out: Vec<PacePoint> = submitted(sessions).into_iter().filter_map(|s| {
        let at = s.submitted_at?;
        let elapsed = (at - s.started_at) / 1000.0;
        if elapsed <= 0.0 || elapsed > 6.0 * 3600.0 || s.question_ids.is_empty() { return None; }
        let official = if s.track == "mixed" { None } else { official_pace_sec(&s.track) };
        Some(PacePoint {
            id: s.id.clone(),
            label: s.label.clone(),
            at,
            sec_per_item: (elapsed / (s.question_ids.len() as f64)).round() as u64,
            official_sec: official,
            timed: s.time_limit_sec.is_some(),
        })
    }).collect();
    if out.len() > max_points {
        out = out.split_off(out.len() - max_points);
    }
    out
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Readiness {
    pub track: String,
    pub band: &'static str,
    pub pct: Option<usize>,
    pub basis: usize,
    pub mocks: usize,
}

pub fn cse_readiness(sessions: &[Session], track: &str) -> Readiness {
    let mut list: Vec<&Session> = submitted(sessions).into_iter().filter(|s| s.track == track).collect();
    list.reverse();
    let (mut correct, mut total, mut mocks) = (0usize, 0usize, 0usize);
    for s in list {
        if total >= 300 { break; }
        let sc = score_session(s);
        correct += sc.correct;
        total += sc.total;
        if s.kind.as_deref() == Some("mock") { mocks += 1; }
    }
    if total < 50 {
        return Readiness {
            track: track.into(),
            band: "not-enough",
            pct: if total > 0 { Some(((100 * correct) as f64 / (total as f64)).round() as usize) } else { None },
            basis: total,
            mocks,
        };
    }
    let pct = ((100 * correct) as f64 / (total as f64)).round() as usize;
    let band = if pct >= 85 { "above" } else if pct >= 75 { "borderline" } else { "below" };
    Readiness { track: track.into(), band, pct: Some(pct), basis: total, mocks }
}
