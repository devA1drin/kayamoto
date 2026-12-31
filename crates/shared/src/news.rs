use serde::{Deserialize, Serialize};
use std::collections::HashSet;

pub const NEWS_REVALIDATE_SECONDS: u64 = 10800;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct NewsItem {
    pub agency: String,
    pub title: String,
    pub url: String,
    #[serde(rename = "sourceDomain")]
    pub source_domain: String,
    #[serde(rename = "publishedAt")]
    pub published_at: Option<String>,
    pub summary: Option<String>,
    pub via: String,
    pub relevant: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct NewsSourceStatus {
    pub name: String,
    pub agency: String,
    pub url: String,
    pub state: String,
    pub count: usize,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct NewsCounts {
    pub all: usize,
    pub cse: usize,
    pub dict: usize,
    #[serde(rename = "examRelevant")]
    pub exam_relevant: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewsReport {
    pub items: Vec<NewsItem>,
    pub sources: Vec<NewsSourceStatus>,
    #[serde(rename = "checkedAt")]
    pub checked_at: String,
    #[serde(default)]
    pub counts: Option<NewsCounts>,
    #[serde(rename = "revalidateSeconds", default)]
    pub revalidate_seconds: Option<u64>,
}

pub fn exam_relevant(title: &str, agency: &str) -> bool {
    let low = title.to_lowercase();
    if agency == "cse" {
        low.contains("cse") || low.contains("examination") || low.contains("exam")
            || low.contains("examinee") || low.contains("civil service ratin")
            || low.contains("report of ratin") || low.contains("eligibility")
            || low.contains("school assignment")
    } else {
        low.contains("proficiency") || low.contains("certificat")
            || low.contains("ilcdb") || low.contains("ict competenc")
            || low.contains("diagnostic exam") || low.contains("programming exam")
    }
}

pub fn filter_news<'a>(items: &'a [NewsItem], agency: &str, all_agency: bool) -> Vec<&'a NewsItem> {
    items.iter().filter(|i| (agency == "all" || i.agency == agency) && (all_agency || i.relevant)).collect()
}

fn decode_xml(s: &str) -> String {
    s.replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&apos;", "'")
        .trim()
        .to_string()
}

fn extract_tag(block: &str, tag: &str) -> Option<String> {
    let open = format!("<{tag}");
    let start = block.find(&open)?;
    let after_open = &block[start + open.len()..];
    let gt = after_open.find('>')?;
    let rest = &after_open[gt + 1..];
    let close = format!("</{tag}>");
    let end = rest.find(&close)?;
    let raw = rest[..end].trim();
    let stripped = raw.strip_prefix("<![CDATA[").and_then(|x| x.strip_suffix("]]>")).unwrap_or(raw);
    Some(decode_xml(stripped))
}

/// Lightweight RSS parser for Google News & official RSS feeds.
pub fn parse_rss_items(xml: &str, agency: &str, is_google: bool) -> Vec<NewsItem> {
    let expected_domain = if agency == "cse" { "csc.gov.ph" } else { "dict.gov.ph" };
    let mut items = Vec::new();
    let mut rest = xml;
    while let Some(start) = rest.find("<item>") {
        let after = &rest[start + 6..];
        let Some(end) = after.find("</item>") else { break };
        let block = &after[..end];
        rest = &after[end + 7..];

        let Some(title) = extract_tag(block, "title") else { continue };
        let Some(link) = extract_tag(block, "link") else { continue };
        if title.is_empty() || (!link.starts_with("https://") && !link.starts_with("http://")) { continue; }
        let pub_date = extract_tag(block, "pubDate");
        let source_url = block.find("<source ").and_then(|i| {
            let sub = &block[i..];
            let u = sub.find("url=\"")?;
            let after_u = &sub[u + 5..];
            let q = after_u.find('"')?;
            Some(after_u[..q].to_string())
        });
        let domain = source_url.as_deref().unwrap_or(&link);
        if is_google && !domain.contains(expected_domain) && !title.to_lowercase().contains(expected_domain) {
            // Keep official-domain Google News results only
            if !domain.contains(".gov.ph") { continue; }
        }
        items.push(NewsItem {
            agency: agency.to_string(),
            relevant: exam_relevant(&title, agency),
            title,
            url: link,
            source_domain: expected_domain.to_string(),
            published_at: pub_date,
            summary: None,
            via: if is_google { "google-news".into() } else { "official".into() },
        });
    }
    items
}

pub fn dedupe_news(items: Vec<NewsItem>) -> Vec<NewsItem> {
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for item in items {
        let key = format!("{}|{}", item.agency, item.title.to_lowercase());
        if seen.insert(key) {
            out.push(item);
        }
    }
    out
}
