pub const PROTECTED_PREFIXES: [&str; 8] = [
    "/practice", "/session", "/mock", "/drill", "/review", "/history", "/analytics", "/rooms",
];

pub const SERVICE_UNAVAILABLE_MESSAGE: &str =
    "The study-account service is not reachable right now. Please try again in a few minutes.";

pub fn needs_auth(path: &str) -> bool {
    PROTECTED_PREFIXES.iter().any(|p| path == *p || path.starts_with(&format!("{p}/")))
}

pub fn safe_next_path(raw: Option<&str>) -> String {
    let Some(v) = raw else { return "/".into() };
    if v.starts_with('/') && !v.starts_with("//") && !v.contains('\r') && !v.contains('\n') {
        v.to_string()
    } else {
        "/".into()
    }
}

pub fn auth_service_unreachable(msg: &str) -> bool {
    let low = msg.to_lowercase();
    low.contains("authretryablefetcherror")
        || low.contains("fetch failed")
        || low.contains("failed to fetch")
        || low.contains("load failed")
        || low.contains("networkerror")
        || low.contains("network request failed")
        || low.contains("econnrefused")
        || low.contains("enotfound")
        || low.contains("unreachable")
        || low.contains("timed out")
}

pub fn normalize_room_code(raw: &str) -> String {
    raw.chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| c.to_ascii_uppercase())
        .take(6)
        .collect()
}

pub fn is_valid_room_code(code: &str) -> bool {
    code.len() == 6 && code.chars().all(|c| matches!(c, 'A'..='H' | 'J'..='N' | 'P'..='Z' | '2'..='9'))
}

pub fn room_error(raw: &str) -> &'static str {
    let low = raw.to_lowercase();
    if low.contains("no room") { "No room with that code." }
    else if low.contains("already started") || low.contains("not open") { "That room has already started or closed." }
    else if low.contains("full") { "That room is full (30 members max)." }
    else if low.contains("already submitted") { "Your result is already in the room." }
    else if low.contains("limit") || low.contains("5 open") { "You already have 5 open rooms." }
    else if low.contains("host") { "Only the host can do that." }
    else { "The study-room service is not reachable right now. Please try again." }
}
