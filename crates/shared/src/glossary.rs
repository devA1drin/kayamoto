use crate::content::glossary;
use std::collections::HashSet;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum GlossaryPiece {
    Plain(String),
    Term { text: String, id: String },
}

pub fn glossary_areas_for(subject: &str) -> Vec<&'static str> {
    match subject {
        "verbal-en" | "verbal-fil" => vec!["verbal"],
        "numerical" => vec!["numerical"],
        "analytical" => vec!["analytical", "numerical"],
        "clerical" => vec!["verbal"],
        "general-info" => vec!["general"],
        _ => vec!["ict"],
    }
}

fn is_word_byte(b: u8) -> bool { b.is_ascii_alphanumeric() || b == b'_' }

/// Splits `text` so the first whole-word occurrence of each matching glossary term is linked.
pub fn glossary_split(text: &str, used: &mut HashSet<String>, areas: &[&str]) -> Vec<GlossaryPiece> {
    let lower = text.to_lowercase();
    let bytes = lower.as_bytes();
    let mut hits: Vec<(usize, usize, String)> = Vec::new();
    for term in glossary() {
        if !areas.is_empty() && !areas.contains(&term.area.as_str()) { continue; }
        if used.contains(&term.id) { continue; }
        let mut best: Option<(usize, usize)> = None;
        for m in &term.matches {
            let pat = m.to_lowercase();
            let plen = pat.len();
            if plen == 0 { continue; }
            let mut from = 0;
            while let Some(rel) = lower[from..].find(&pat) {
                let start = from + rel;
                let end = start + plen;
                let left_ok = start == 0 || !is_word_byte(bytes[start - 1]);
                let right_ok = end == bytes.len() || !is_word_byte(bytes[end]);
                if left_ok && right_ok {
                    if best.map(|(bs, _)| start < bs).unwrap_or(true) {
                        best = Some((start, end));
                    }
                    break;
                }
                from = start + 1;
            }
        }
        if let Some((s, e)) = best {
            hits.push((s, e, term.id.clone()));
        }
    }
    hits.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| (b.1 - b.0).cmp(&(a.1 - a.0))));
    let mut out = Vec::new();
    let mut cursor = 0usize;
    for (s, e, id) in hits {
        if s < cursor || used.contains(&id) { continue; }
        if !text.is_char_boundary(s) || !text.is_char_boundary(e) { continue; }
        if s > cursor {
            out.push(GlossaryPiece::Plain(text[cursor..s].to_string()));
        }
        out.push(GlossaryPiece::Term { text: text[s..e].to_string(), id: id.clone() });
        used.insert(id);
        cursor = e;
    }
    if cursor < text.len() {
        out.push(GlossaryPiece::Plain(text[cursor..].to_string()));
    }
    if out.is_empty() {
        out.push(GlossaryPiece::Plain(text.to_string()));
    }
    out
}
