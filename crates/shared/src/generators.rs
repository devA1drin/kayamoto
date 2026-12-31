use crate::content::{questions, Question};
use crate::rng::Rng;

fn fmt_commas(n: i64) -> String {
    let neg = n < 0;
    let s = n.abs().to_string();
    let mut out = String::new();
    for (i, c) in s.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 { out.push(','); }
        out.push(c);
    }
    if neg { out.push('-'); }
    out.chars().rev().collect()
}

fn peso(n: i64) -> String { format!("₱{}", fmt_commas(n)) }

fn assemble(
    id: String,
    skill: &str,
    prompt: String,
    correct: i64,
    candidates: &[i64],
    fmt: fn(i64) -> String,
    explanation: String,
    seed: u32,
    difficulty: &str,
) -> Question {
    let mut distractors: Vec<i64> = Vec::new();
    let push_opt = |list: &mut Vec<i64>, c: i64| {
        if list.len() < 3 && c != correct && !list.contains(&c) { list.push(c); }
    };
    for &c in candidates { push_opt(&mut distractors, c); }
    let delta = ((correct.abs() as f64) * 0.1).round().max(1.0) as i64;
    let mut k = 1i64;
    while distractors.len() < 3 {
        push_opt(&mut distractors, correct + k * delta);
        push_opt(&mut distractors, correct - k * delta);
        k += 1;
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

pub fn generate_by_template(name: &str, seed: u32) -> Option<Question> {
    let mut rng = Rng::new(seed);
    match name {
        "percent" => {
            let p = *rng.pick(&[5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75]);
            let n = rng.rand_int(2, 60) * 50;
            let base = if p % 2 == 0 { n } else { ((n + 99) / 100) * 100 };
            let value = (p * base) / 100;
            Some(assemble(
                format!("g:percent:{seed}"), "basic-operations",
                format!("What is {p}% of {}?", fmt_commas(base)),
                value, &[value + base / 20, value - base / 20, value * 10, value + 10],
                fmt_commas,
                format!("{p}% means {p}/100. {p}/100 × {} = {}.", fmt_commas(base), fmt_commas(value)),
                seed, "easy",
            ))
        }
        "discount" => {
            let d = *rng.pick(&[10, 15, 20, 25, 30, 40]);
            let price = rng.rand_int(3, 60) * 100;
            let off = (price * d) / 100;
            let value = price - off;
            Some(assemble(
                format!("g:discount:{seed}"), "word-problems",
                format!("An item priced at {} is sold at a {d}% discount. What is the sale price?", peso(price)),
                value, &[off, price - d, price + off, value - 100],
                peso,
                format!("The discount is {d}% of {} = {}. Sale price = {} − {} = {}.", peso(price), peso(off), peso(price), peso(off), peso(value)),
                seed, "easy",
            ))
        }
        "aseq" => {
            let a = rng.rand_int(2, 40);
            let d = *rng.pick(&[3, 4, 6, 7, 8, 9, 11, 12, -3, -4, -5]);
            let terms: Vec<i64> = (0..5).map(|i| a + i * d).collect();
            let value = a + 5 * d;
            let s: Vec<String> = terms.iter().map(|t| t.to_string()).collect();
            Some(assemble(
                format!("g:aseq:{seed}"), "number-sequence",
                format!("What number comes next? {}, ___", s.join(", ")),
                value, &[value + d, value - d, value + 1, value - 1],
                |n| n.to_string(),
                format!("Each term {} by {}. {} {} {} = {value}.", if d > 0 { "increases" } else { "decreases" }, d.abs(), terms[4], if d > 0 { "+" } else { "−" }, d.abs()),
                seed, "easy",
            ))
        }
        "gseq" => {
            let a = rng.rand_int(1, 12);
            let r: i64 = *rng.pick(&[2, 3]);
            let terms: Vec<i64> = (0..5).map(|i| a * r.pow(i)).collect();
            let value = a * r.pow(5);
            let diff = terms[4] - terms[3];
            let s: Vec<String> = terms.iter().map(|t| t.to_string()).collect();
            Some(assemble(
                format!("g:gseq:{seed}"), "number-sequence",
                format!("What number comes next? {}, ___", s.join(", ")),
                value, &[terms[4] + diff, value + r, value - a, terms[4] * (r + 1)],
                fmt_commas,
                format!("Each term is multiplied by {r}. {} × {r} = {}.", fmt_commas(terms[4]), fmt_commas(value)),
                seed, "medium",
            ))
        }
        "work" => {
            const PAIRS: [(i64, i64); 6] = [(3, 6), (4, 12), (6, 12), (6, 18), (10, 15), (12, 24)];
            let (a, b) = *rng.pick(&PAIRS);
            let value = (a * b) / (a + b);
            Some(assemble(
                format!("g:work:{seed}"), "word-problems",
                format!("Worker A can finish a task in {a} hours and Worker B in {b} hours. Working together, how many hours will it take?"),
                value, &[(a + b) / 2, a + b, b - a, value + 2],
                |n| format!("{n} hours"),
                format!("Combined rate = 1/{a} + 1/{b} = {}/{}. Time = {}/{} = {value} hours.", a + b, a * b, a * b, a + b),
                seed, "medium",
            ))
        }
        "speed" => {
            let rate = *rng.pick(&[40, 45, 50, 60, 65, 70, 75, 80]);
            let hours = rng.rand_int(2, 6);
            let dist = rate * hours;
            Some(assemble(
                format!("g:speed:{seed}"), "word-problems",
                format!("A bus travels at an average speed of {rate} km/h for {hours} hours. How far does it travel?"),
                dist, &[rate + hours, dist + rate, dist - rate, (rate * hours) / 2],
                |n| format!("{} km", fmt_commas(n)),
                format!("Distance = rate × time = {rate} × {hours} = {} km.", fmt_commas(dist)),
                seed, "easy",
            ))
        }
        "interest" => {
            let p = rng.rand_int(2, 25) * 1000;
            let r = *rng.pick(&[4, 5, 6, 8, 10, 12]);
            let t = rng.rand_int(1, 5);
            let value = (p * r * t) / 100;
            Some(assemble(
                format!("g:interest:{seed}"), "word-problems",
                format!("What is the simple interest on {} invested at {r}% per year for {t} year(s)?", peso(p)),
                value, &[p + value, value * 2, (p * r) / 100, value + 500],
                peso,
                format!("I = P × r × t = {} × {r}% × {t} = {}.", peso(p), peso(value)),
                seed, "medium",
            ))
        }
        "ratio" => {
            let a = rng.rand_int(2, 7);
            let b = rng.rand_int(2, 7);
            let unit = rng.rand_int(3, 18) * 5;
            let total = (a + b) * unit;
            let value = a * unit;
            Some(assemble(
                format!("g:ratio:{seed}"), "word-problems",
                format!("A sum of {} is divided in the ratio {a}:{b}. What is the first share?", peso(total)),
                value, &[b * unit, total / 2, value + unit, total / a],
                peso,
                format!("Total parts = {a} + {b} = {}. One part = {} ÷ {} = {}. First share = {a} × {} = {}.", a + b, peso(total), a + b, peso(unit), peso(unit), peso(value)),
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
        let seed: u32 = parts.next()?.parse().ok()?;
        return generate_by_template(name, seed);
    }
    questions().iter().find(|q| q.id == id).cloned()
}

pub fn generate_set(seed: u32, count: usize) -> Vec<Question> {
    const NAMES: [&str; 8] = ["percent", "discount", "aseq", "gseq", "work", "speed", "interest", "ratio"];
    let mut out = Vec::with_capacity(count);
    for i in 0..count {
        let name = NAMES[i % NAMES.len()];
        let s = seed.wrapping_add((i as u32).wrapping_mul(2654435761));
        if let Some(q) = generate_by_template(name, s) {
            out.push(q);
        }
    }
    out
}
