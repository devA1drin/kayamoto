use base64::Engine;
use kayamoto_shared::news::{dedupe_news, filter_news, parse_rss_items, NewsCounts, NewsItem, NewsReport, NewsSourceStatus, NEWS_REVALIDATE_SECONDS};
use serde::Deserialize;
use std::time::Duration;
use vercel_runtime::Request;

pub enum AuthStatus {
    Authenticated(String),
    Unauthenticated,
    Unreachable,
}

#[derive(Deserialize)]
struct SbUser { id: String }

fn extract_bearer_or_cookie(req: &Request) -> Option<String> {
    if let Some(auth) = req.headers().get("authorization").and_then(|v| v.to_str().ok()) {
        if let Some(tok) = auth.strip_prefix("Bearer ").or_else(|| auth.strip_prefix("bearer ")) {
            if !tok.trim().is_empty() { return Some(tok.trim().to_string()); }
        }
    }
    let cookie_hdr = req.headers().get("cookie")?.to_str().ok()?;
    let mut parts: Vec<(usize, String)> = Vec::new();
    let mut single: Option<String> = None;
    for kv in cookie_hdr.split(';') {
        let mut it = kv.trim().splitn(2, '=');
        let name = it.next()?.trim();
        let val = it.next()?.trim();
        if name.starts_with("sb-") && name.contains("-auth-token") {
            if let Some(idx_str) = name.rsplit('.').next().filter(|s| s.chars().all(|c| c.is_ascii_digit())) {
                if let Ok(idx) = idx_str.parse::<usize>() {
                    parts.push((idx, val.to_string()));
                    continue;
                }
            }
            single = Some(val.to_string());
        }
    }
    let raw = if !parts.is_empty() {
        parts.sort_by_key(|(i, _)| *i);
        parts.into_iter().map(|(_, v)| v).collect::<String>()
    } else {
        single?
    };
    let decoded = if let Some(b64) = raw.strip_prefix("base64-") {
        let bytes = base64::engine::general_purpose::URL_SAFE_NO_PAD
            .decode(b64.trim_end_matches('='))
            .or_else(|_| base64::engine::general_purpose::STANDARD.decode(b64))
            .ok()?;
        String::from_utf8(bytes).ok()?
    } else {
        url::form_urlencoded::parse(format!("x={raw}").as_bytes()).next().map(|(_, v)| v.into_owned()).unwrap_or(raw)
    };
    let v: serde_json::Value = serde_json::from_str(&decoded).ok()?;
    v.get("access_token").and_then(|t| t.as_str()).map(|s| s.to_string())
}

pub fn supabase_config() -> Option<(String, String)> {
    let url = std::env::var("NEXT_PUBLIC_SUPABASE_URL").or_else(|_| std::env::var("SUPABASE_URL")).ok()?;
    let key = std::env::var("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
        .or_else(|_| std::env::var("NEXT_PUBLIC_SUPABASE_ANON_KEY"))
        .or_else(|_| std::env::var("SUPABASE_ANON_KEY"))
        .ok()?;
    if url.is_empty() || key.is_empty() { None } else { Some((url.trim_end_matches('/').to_string(), key)) }
}

pub async fn verify_user(req: &Request) -> AuthStatus {
    let Some(token) = extract_bearer_or_cookie(req) else {
        return AuthStatus::Unauthenticated;
    };
    let Some((url, key)) = supabase_config() else {
        return AuthStatus::Unreachable;
    };
    let client = reqwest::Client::builder().timeout(Duration::from_secs(7)).build().unwrap();
    match client.get(format!("{url}/auth/v1/user"))
        .header("apikey", &key)
        .header("Authorization", format!("Bearer {token}"))
        .send().await
    {
        Ok(resp) if resp.status().is_success() => {
            if let Ok(u) = resp.json::<SbUser>().await {
                AuthStatus::Authenticated(u.id)
            } else {
                AuthStatus::Unauthenticated
            }
        }
        Ok(resp) if resp.status().is_server_error() => AuthStatus::Unreachable,
        Ok(_) => AuthStatus::Unauthenticated,
        Err(_) => AuthStatus::Unreachable,
    }
}

pub fn same_origin(req: &Request) -> bool {
    let Some(origin) = req.headers().get("origin").and_then(|v| v.to_str().ok()) else { return true };
    let host = req.headers().get("x-forwarded-host")
        .or_else(|| req.headers().get("host"))
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    if host.is_empty() { return true; }
    origin == format!("https://{host}") || origin == format!("http://{host}")
}

pub async fn fetch_news_report() -> NewsReport {
    let sources_def = [
        ("Google News index · csc.gov.ph", "cse", "https://news.google.com/rss/search?q=site%3Acsc.gov.ph&hl=en-PH&gl=PH&ceid=PH%3Aen"),
        ("Google News index · CSC examinations", "cse", "https://news.google.com/rss/search?q=site%3Acsc.gov.ph+(CSE+OR+examination+OR+exam)&hl=en-PH&gl=PH&ceid=PH%3Aen"),
        ("Google News index · DICT certification", "dict", "https://news.google.com/rss/search?q=site%3Adict.gov.ph+(proficiency+OR+certification+OR+ILCDB)&hl=en-PH&gl=PH&ceid=PH%3Aen"),
        ("Google News index · dict.gov.ph", "dict", "https://news.google.com/rss/search?q=site%3Adict.gov.ph&hl=en-PH&gl=PH&ceid=PH%3Aen"),
    ];
    let client = reqwest::Client::builder().timeout(Duration::from_secs(8)).build().unwrap();
    let mut all_items: Vec<NewsItem> = Vec::new();
    let mut statuses: Vec<NewsSourceStatus> = Vec::new();

    let mut handles = Vec::new();
    for (name, agency, url) in sources_def {
        let c = client.clone();
        handles.push(tokio::spawn(async move {
            let mut st = NewsSourceStatus {
                name: name.into(), agency: agency.into(), url: url.into(),
                state: "unavailable".into(), count: 0, detail: "Source temporarily unavailable".into(),
            };
            match c.get(url).header("Accept", "application/rss+xml, application/xml, text/xml").send().await {
                Ok(r) if r.status().is_success() => {
                    if let Ok(body) = r.text().await {
                        let items = parse_rss_items(&body, agency, true);
                        st.state = "ok".into();
                        st.count = items.len();
                        st.detail = if items.is_empty() { "No matching entries in the current source".into() } else { "Retrieved successfully".into() };
                        return (items, st);
                    }
                }
                Ok(r) => { st.detail = format!("HTTP {}; other sources are still checked", r.status().as_u16()); }
                Err(_) => {}
            }
            (vec![], st)
        }));
    }
    for h in handles {
        if let Ok((items, st)) = h.await {
            all_items.extend(items);
            statuses.push(st);
        }
    }
    let items = dedupe_news(all_items);
    let counts = NewsCounts {
        all: items.len(),
        cse: filter_news(&items, "cse", true).len(),
        dict: filter_news(&items, "dict", true).len(),
        exam_relevant: filter_news(&items, "all", false).len(),
    };
    NewsReport {
        items,
        sources: statuses,
        checked_at: chrono::Utc::now().to_rfc3339(),
        counts: Some(counts),
        revalidate_seconds: Some(NEWS_REVALIDATE_SECONDS),
    }
}

pub async fn keep_account_service_awake() -> String {
    let Some((url, key)) = supabase_config() else { return "not-configured".into() };
    let client = reqwest::Client::builder().timeout(Duration::from_secs(8)).build().unwrap();
    match client.post(format!("{url}/rest/v1/rpc/get_site_counters"))
        .header("apikey", &key)
        .header("Content-Type", "application/json")
        .body("{}")
        .send().await
    {
        Ok(r) if r.status().is_success() => "ok".into(),
        Ok(r) => format!("http-{}", r.status().as_u16()),
        Err(_) => "unreachable".into(),
    }
}
