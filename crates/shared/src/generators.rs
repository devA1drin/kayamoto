//! Generated numerical drills — a faithful port of master `src/lib/generators.ts`.
//!
//! Each template turns a seed into a fully worked question. The id encodes the
//! template and seed ("g:<template>:<seed>"), so a saved session can rebuild the
//! exact same item later without storing its text.

use crate::content::{questions, Question};
use crate::rng::Rng;
use std::collections::HashSet;

/// Format like JS `Number.prototype.toLocaleString("en-US")` (integers and short decimals).
fn fmt_locale(n: f64) -> String {
    let neg = n < 0.0;
    let a = n.abs();
    let rounded = (a * 1000.0).round() / 1000.0;
    let int_part = rounded.trunc() as u64;
    let s = int_part.to_string();
    let mut grouped = String::new();
    for (i, c) in s.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 { grouped.push(','); }
        grouped.push(c);
    }
    let mut out: String = grouped.chars().rev().collect();
    let frac = rounded - rounded.trunc();
    if frac > 1e-9 {
        let mut f = format!("{:.3}", frac);
        f = f[2..].trim_end_matches('0').to_string();
        out.push('.');
        out.push_str(&f);
    }
    if neg { format!("-{out}") } else { out }
}

fn peso(n: f64) -> String { format!("₱{}", fmt_locale(n)) }

/// JS `String(n)` for the values these templates produce.
fn fmt_plain_js(n: f64) -> String {
    if (n - n.round()).abs() < 1e-9 { format!("{}", n.round() as i64) } else { format!("{n}") }
}

#[allow(clippy::too_many_arguments)]
fn assemble(
    id: String,
    skill: &str,
    prompt: String,
    correct: f64,
    candidates: &[f64],
    fmt: fn(f64) -> String,
    explanation: String,
    seed: u32,
    difficulty: &str,
) -> Question {
    let mut distractors: Vec<f64> = Vec::new();
    let add = |list: &mut Vec<f64>, c: f64| {
        if list.len() < 3 && c.is_finite() && c != correct && !list.contains(&c) { list.push(c); }
    };
    for &c in candidates { add(&mut distractors, c); }
    // Fallbacks so every item always has four distinct options.
    let delta = (correct.abs() * 0.1).round().max(1.0);
    let mut k = 1.0;
    while distractors.len() < 3 {
        add(&mut distractors, correct + k * delta);
        add(&mut distractors, correct - k * delta);
        k += 1.0;
    }
    let mut rng = Rng::new(seed ^ 0x9e3779b9);
    let mut all = vec![correct];
    all.extend(distractors);
    let values = rng.shuffle(&all);
    let answer = values.iter().position(|&v| v == correct).unwrap_or(0);
    Question {
        id,
        subject: "numerical".into(),
        skill: skill.into(),
        difficulty: difficulty.into(),
        lang: "en".into(),
        passage: None,
        code: None,
        code_lang: None,
        prompt,
        choices: values.into_iter().map(fmt).collect(),
        answer,
        explanation,
    }
}

pub const TEMPLATE_IDS: [&str; 8] = ["percent", "discount", "aseq", "gseq", "work", "ratio", "interest", "average"];

pub fn generate_by_template(name: &str, seed: u32) -> Option<Question> {
    let mut rng = Rng::new(seed);
    match name {
        "percent" => {
            let p = *rng.pick(&[5i64, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75]);
            let n = rng.rand_int(2, 60) * 50;
            // 50-multiples keep p% of n whole for even p; odd p uses 100-multiples.
            let base = if p % 2 == 0 { n } else { ((n + 99) / 100) * 100 };
            let (p, base) = (p as f64, base as f64);
            let value = (p * base) / 100.0;
            Some(assemble(
                format!("g:percent:{seed}"), "basic-operations",
                format!("What is {}% of {}?", fmt_plain_js(p), fmt_locale(base)),
                value, &[value + base / 20.0, value - base / 20.0, value * 10.0, value + 10.0],
                fmt_locale,
                format!("{p}% means {p}/100. {p}/100 × {} = {}.", fmt_locale(base), fmt_locale(value)),
                seed, "easy",
            ))
        }
        "discount" => {
            let d = *rng.pick(&[10i64, 15, 20, 25, 30, 40]) as f64;
            let price = (rng.rand_int(3, 60) * 100) as f64;
            let off = (price * d) / 100.0;
            let value = price - off;
            Some(assemble(
                format!("g:discount:{seed}"), "word-problems",
                format!("An item priced at {} is sold at a {d}% discount. What is the sale price?", peso(price)),
                value, &[off, price - d, price + off, value - 100.0],
                peso,
                format!("The discount is {d}% of {} = {}. Sale price = {} − {} = {}. Shortcut: {}% of {}.", peso(price), peso(off), peso(price), peso(off), peso(value), 100.0 - d, peso(price)),
                seed, "easy",
            ))
        }
        "aseq" => {
            let a = rng.rand_int(2, 40);
            let d = *rng.pick(&[3i64, 4, 6, 7, 8, 9, 11, 12, -3, -4, -5]);
            let terms: Vec<i64> = (0..5).map(|i| a + i * d).collect();
            let value = a + 5 * d;
            let s: Vec<String> = terms.iter().map(|t| t.to_string()).collect();
            Some(assemble(
                format!("g:aseq:{seed}"), "number-sequence",
                format!("What number comes next? {}, ___", s.join(", ")),
                value as f64, &[(value + d) as f64, (value - d) as f64, (value + 1) as f64, (value - 1) as f64],
                fmt_plain_js,
                format!("Each term {} by {}. {} {} {} = {value}.", if d > 0 { "increases" } else { "decreases" }, d.abs(), terms[4], if d > 0 { "+" } else { "−" }, d.abs()),
                seed, "easy",
            ))
        }
        "gseq" => {
            let a = rng.rand_int(1, 12);
            let r: i64 = *rng.pick(&[2i64, 3]);
            let terms: Vec<i64> = (0..5).map(|i| a * r.pow(i as u32)).collect();
            let value = a * r.pow(5);
            let diff = terms[4] - terms[3];
            let s: Vec<String> = terms.iter().map(|t| t.to_string()).collect();
            Some(assemble(
                format!("g:gseq:{seed}"), "number-sequence",
                format!("What number comes next? {}, ___", s.join(", ")),
                value as f64, &[(terms[4] + diff) as f64, (value + r) as f64, (value - a) as f64, (terms[4] * (r + 1)) as f64],
                fmt_locale,
                format!("Each term is multiplied by {r}. {} × {r} = {}.", fmt_locale(terms[4] as f64), fmt_locale(value as f64)),
                seed, "medium",
            ))
        }
        "work" => {
            // Pairs chosen so the combined time is a whole number of hours.
            const PAIRS: [(i64, i64); 10] = [
                (3, 6), (4, 12), (6, 12), (10, 15), (12, 24), (20, 30), (6, 30), (8, 24), (12, 36), (15, 30),
            ];
            let (a, b) = *rng.pick(&PAIRS);
            let (af, bf) = (a as f64, b as f64);
            let value = (af * bf) / (af + bf);
            Some(assemble(
                format!("g:work:{seed}"), "word-problems",
                format!("One clerk can encode a batch of records in {a} hours; another can do the same batch in {b} hours. Working together at these rates, how many hours will they take?"),
                value, &[(af + bf) / 2.0, af + bf, bf - af, value + 1.0],
                |n| format!("{} hours", fmt_locale(n)),
                format!("Add the hourly rates: 1/{a} + 1/{b} = {}/{} of the batch per hour. Time = {}/{} = {} hours. (Averaging the times is a common trap.)", a + b, a * b, a * b, a + b, fmt_locale(value)),
                seed, "hard",
            ))
        }
        "ratio" => {
            let (m, n) = *rng.pick(&[(2i64, 3i64), (3, 5), (4, 5), (5, 7), (3, 4), (2, 5), (5, 8), (7, 9)]);
            let unit = (rng.rand_int(2, 40) * 500) as f64;
            let (mf, nf) = (m as f64, n as f64);
            let total = unit * (mf + nf);
            let value = unit * nf;
            Some(assemble(
                format!("g:ratio:{seed}"), "word-problems",
                format!("{} is divided between two offices in the ratio {m} : {n}. How much does the office with the larger share receive?", peso(total)),
                value, &[unit * mf, total / 2.0, unit * (nf + 1.0), total - unit],
                peso,
                format!("There are {m} + {n} = {} parts. One part = {} ÷ {} = {}. Larger share = {n} × {} = {}.", m + n, peso(total), m + n, peso(unit), peso(unit), peso(value)),
                seed, "medium",
            ))
        }
        "interest" => {
            let principal = (rng.rand_int(2, 30) * 2000) as f64;
            let rate = *rng.pick(&[4i64, 5, 6, 8, 10, 12]) as f64;
            let months = *rng.pick(&[3i64, 6, 9, 12, 18, 24]) as f64;
            let value = (principal * rate * months) / 1200.0;
            Some(assemble(
                format!("g:interest:{seed}"), "word-problems",
                format!("What is the simple interest on {} at {rate}% per year for {months} months?", peso(principal)),
                value, &[(principal * rate) / 100.0, (principal * rate * months) / 100.0, value * 2.0, value + (principal * rate) / 1200.0],
                peso,
                format!("I = P × r × t = {} × {} × {months}/12 = {}. Convert months to years before multiplying.", peso(principal), rate / 100.0, peso(value)),
                seed, "medium",
            ))
        }
        "average" => {
            let target = rng.rand_int(78, 92);
            let a = rng.rand_int(70, 98);
            let b = rng.rand_int(70, 98);
            let c = rng.rand_int(70, 98);
            let mut value = target * 4 - (a + b + c);
            // Keep the required score realistic (60–100); otherwise nudge the target.
            let mut t = target;
            while value > 100 || value < 60 {
                t += if value > 100 { -1 } else { 1 };
                value = t * 4 - (a + b + c);
            }
            Some(assemble(
                format!("g:average:{seed}"), "word-problems",
                format!("A reviewee scored {a}, {b} and {c} on three practice tests. What score is needed on the fourth test for an average of {t}?"),
                value as f64, &[t as f64, ((a + b + c) as f64 / 3.0).round(), (value + 4) as f64, (value - 4) as f64],
                fmt_plain_js,
                format!("An average of {t} over 4 tests needs a total of {}. The first three sum to {}, so the fourth must be {} − {} = {value}.", t * 4, a + b + c, t * 4, a + b + c),
                seed, "medium",
            ))
        }
        _ => None,
    }
}

pub fn is_generated_id(id: &str) -> bool { id.starts_with("g:") }

pub fn resolve_question(id: &str) -> Option<Question> {
    if let Some(rest) = id.strip_prefix("g:") {
        let mut parts = rest.splitn(2, ':');
        let name = parts.next()?;
        let seed_str = parts.next()?;
        // Master: Number(seedStr) must be an integer >= 0.
        if seed_str.is_empty() || !seed_str.bytes().all(|b| b.is_ascii_digit()) { return None; }
        let seed: u32 = seed_str.parse().ok()?;
        return generate_by_template(name, seed);
    }
    questions().iter().find(|q| q.id == id).cloned()
}

/// Produce `count` generated questions with unique prompts, deterministically from `seed`.
pub fn generate_set(seed: u32, count: usize) -> Vec<Question> {
    let mut rng = Rng::new(seed);
    let mut out: Vec<Question> = Vec::new();
    let mut prompts: HashSet<String> = HashSet::new();
    let mut guard = 0usize;
    while out.len() < count && guard < count * 40 {
        // Rotate through templates; on a duplicate prompt the next attempt moves to another template.
        let name = TEMPLATE_IDS[guard % TEMPLATE_IDS.len()];
        guard += 1;
        let s = rng.rand_int(1, 1 << 30) as u32;
        let Some(q) = generate_by_template(name, s) else { continue };
        if prompts.contains(&q.prompt) { continue; }
        prompts.insert(q.prompt.clone());
        out.push(q);
    }
    out
}
