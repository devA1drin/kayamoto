//! Dumps Rust-side content and deterministic selections as JSON for parity comparison.
use kayamoto_shared::content::*;
use kayamoto_shared::generators::{generate_set, resolve_question};
use kayamoto_shared::quiz::{choice_order, keeps_order, select_mock_questions, select_questions};
use kayamoto_shared::rng::Rng;
use serde_json::json;
use std::collections::BTreeMap;

fn main() {
    let mut generated = BTreeMap::new();
    for t in ["percent", "discount", "aseq", "gseq", "work", "ratio", "interest", "average"] {
        for s in 0..400u32 {
            let id = format!("g:{t}:{s}");
            generated.insert(id.clone(), resolve_question(&id));
        }
    }
    let mut sets = BTreeMap::new();
    for seed in [1u32, 42, 1234, 99999, 2147483647] {
        sets.insert(seed.to_string(), generate_set(seed, 150).into_iter().map(|q| q.id).collect::<Vec<_>>());
    }
    let mut mocks = BTreeMap::new();
    for t in ["cse-pro", "cse-sub"] { for s in [1u32, 7, 42, 1234, 555555, 99999, 2147483647] {
        mocks.insert(format!("{t}:{s}"), select_mock_questions(t, s));
    }}
    let cases: Vec<(&str, Vec<&str>, usize)> = vec![
        ("cse-pro", vec![], 10), ("cse-pro", vec!["numerical"], 20), ("cse-pro", vec!["numerical"], 150),
        ("cse-sub", vec!["numerical", "clerical"], 30), ("dict", vec![], 25), ("cse-pro", vec!["verbal-en", "analytical"], 15),
    ];
    let mut practice = BTreeMap::new();
    for (t, subs, count) in cases { for seed in [1u32, 42, 1234, 987654] { for g in [true, false] {
        let s: Vec<String> = subs.iter().map(|x| x.to_string()).collect();
        practice.insert(format!("{t}|{}|{count}|{seed}|{g}", subs.join(",")), select_questions(t, &s, count, seed, g));
    }}}
    let mut order = BTreeMap::new();
    let mut ids: Vec<String> = questions().iter().map(|q| q.id.clone()).collect();
    for t in ["percent", "discount", "aseq", "gseq", "work", "ratio", "interest", "average"] { for s in 0..20 { ids.push(format!("g:{t}:{s}")); } }
    for id in ids {
        let Some(q) = resolve_question(&id) else { continue };
        let mut h: u32 = 0;
        for ch in q.id.chars() { h = h.wrapping_mul(31).wrapping_add(ch as u32); }
        let mut rng = Rng::new(h ^ 0x9e3779b9);
        order.insert(id, json!({"order": choice_order(&q, &mut rng), "keep": keeps_order(&q.choices)}));
    }
    let sd = sources_data();
    let ho = handson_data();
    let out = json!({
        "questionBank": questions(),
        "generated": generated,
        "sets": sets,
        "mocks": mocks,
        "practice": practice,
        "order": order,
        "whyWrong": why_wrong(),
        "filipino": translations(),
        "lessons": lessons(),
        "sources": sd.sources,
        "cseFormat": sd.cse_format,
        "dictFacts": sd.dict_facts,
        "lastVerified": sd.last_verified,
        "handsOnAreas": ho.areas,
        "handsOnTasks": ho.tasks,
        "handsOnSolutions": handson_solutions(),
        "glossary": glossary(),
        "subjects": subjects(),
        "tracks": tracks(),
    });
    println!("{}", serde_json::to_string(&out).unwrap());
}
