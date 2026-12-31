use gloo_net::http::Request;
use kayamoto_shared::auth_paths::auth_service_unreachable;
use kayamoto_shared::storage::{merge_progress, StoredState};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use wasm_bindgen::JsCast;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AuthUser {
    pub id: String,
    pub email: Option<String>,
    pub access_token: String,
    pub refresh_token: Option<String>,
    #[serde(default)]
    pub username: Option<String>,
}

#[derive(Debug, Clone)]
pub enum AuthCheckResult {
    SignedIn(AuthUser),
    SignedOut,
    Unreachable,
}

pub fn config() -> Option<(String, String)> {
    let win = web_sys::window();
    let runtime_url = win.as_ref()
        .and_then(|w| js_sys::Reflect::get(w, &"__KAYA_SUPABASE_URL".into()).ok())
        .and_then(|v| v.as_string())
        .filter(|s| !s.is_empty());
    let url = runtime_url
        .or_else(|| option_env!("NEXT_PUBLIC_SUPABASE_URL").map(|s| s.to_string()))
        .unwrap_or_default();
    let key = option_env!("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
        .or_else(|| option_env!("NEXT_PUBLIC_SUPABASE_ANON_KEY"))
        .map(|s| s.to_string())
        .unwrap_or_default();
    if url.is_empty() || key.is_empty() { None } else { Some((url.trim_end_matches('/').to_string(), key)) }
}

fn project_ref(url: &str) -> String {
    url.trim_start_matches("https://")
        .trim_start_matches("http://")
        .split('.')
        .next()
        .unwrap_or("127")
        .split(':')
        .next()
        .unwrap_or("127")
        .to_string()
}

fn cookie_name(url: &str) -> String {
    format!("sb-{}-auth-token", project_ref(url))
}

fn read_cookie(name: &str) -> Option<String> {
    let doc = web_sys::window()?.document()?.dyn_into::<web_sys::HtmlDocument>().ok()?;
    let all = doc.cookie().ok()?;
    for part in all.split(';') {
        let mut it = part.trim().splitn(2, '=');
        if it.next()?.trim() == name {
            return it.next().map(|v| v.trim().to_string());
        }
    }
    None
}

fn write_cookie(name: &str, value: &str, max_age: i64) {
    if let Some(doc) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.dyn_into::<web_sys::HtmlDocument>().ok()) {
        let _ = doc.set_cookie(&format!("{name}={value}; Path=/; Max-Age={max_age}; SameSite=Lax"));
    }
}

fn decode_b64_json(raw: &str) -> Option<Value> {
    let stripped = raw.strip_prefix("base64-").unwrap_or(raw);
    let win = web_sys::window()?;
    let normalized = stripped.replace('-', "+").replace('_', "/");
    let padded = match normalized.len() % 4 {
        2 => format!("{normalized}=="),
        3 => format!("{normalized}="),
        _ => normalized,
    };
    let decoded = win.atob(&padded).ok()?;
    serde_json::from_str(&decoded).ok()
}

fn encode_b64_json(v: &Value) -> Option<String> {
    let win = web_sys::window()?;
    let b64 = win.btoa(&v.to_string()).ok()?;
    Some(format!("base64-{}", b64.replace('+', "-").replace('/', "_").trim_end_matches('=')))
}

pub fn save_session_cookie(access_token: &str, refresh_token: Option<&str>) {
    let Some((url, _)) = config() else { return };
    let val = json!({
        "access_token": access_token,
        "refresh_token": refresh_token.unwrap_or(""),
        "token_type": "bearer"
    });
    if let Some(enc) = encode_b64_json(&val) {
        write_cookie(&cookie_name(&url), &enc, 60 * 60 * 24 * 7);
    }
}

pub fn clear_session_cookie() {
    if let Some((url, _)) = config() {
        write_cookie(&cookie_name(&url), "", 0);
    }
}

pub fn stored_access_token() -> Option<(String, Option<String>)> {
    let (url, _) = config()?;
    let raw = read_cookie(&cookie_name(&url))?;
    let v = decode_b64_json(&raw).or_else(|| serde_json::from_str(&raw).ok())?;
    let tok = v.get("access_token")?.as_str()?.to_string();
    let ref_tok = v.get("refresh_token").and_then(|x| x.as_str()).map(|s| s.to_string());
    if tok.is_empty() { None } else { Some((tok, ref_tok)) }
}

/// Checks URL hash (#access_token=...) from Supabase confirm-email links and saves the cookie.
pub fn consume_url_auth_hash() -> bool {
    let Some(win) = web_sys::window() else { return false };
    let hash = win.location().hash().unwrap_or_default();
    if !hash.contains("access_token=") { return false; }
    let trimmed = hash.trim_start_matches('#');
    let mut access = None;
    let mut refresh = None;
    for pair in trimmed.split('&') {
        let mut kv = pair.splitn(2, '=');
        match (kv.next(), kv.next()) {
            (Some("access_token"), Some(v)) => access = Some(v.to_string()),
            (Some("refresh_token"), Some(v)) => refresh = Some(v.to_string()),
            _ => {}
        }
    }
    if let Some(tok) = access {
        save_session_cookie(&tok, refresh.as_deref());
        if let Ok(hist) = win.history() {
            let path = win.location().pathname().unwrap_or_else(|_| "/account".into());
            let search = win.location().search().unwrap_or_default();
            let _ = hist.replace_state_with_url(&wasm_bindgen::JsValue::NULL, "", Some(&format!("{path}{search}")));
        }
        return true;
    }
    false
}

pub async fn check_session() -> AuthCheckResult {
    consume_url_auth_hash();
    let Some((url, key)) = config() else { return AuthCheckResult::SignedOut };
    let Some((token, refresh)) = stored_access_token() else { return AuthCheckResult::SignedOut };
    let resp = Request::get(&format!("{url}/auth/v1/user"))
        .header("apikey", &key)
        .header("Authorization", &format!("Bearer {token}"))
        .send().await;
    match resp {
        Ok(r) if r.ok() => {
            if let Ok(v) = r.json::<Value>().await {
                let id = v.get("id").and_then(|x| x.as_str()).unwrap_or("").to_string();
                if id.is_empty() { return AuthCheckResult::SignedOut; }
                let email = v.get("email").and_then(|x| x.as_str()).map(|s| s.to_string());
                let uname = v.get("user_metadata").and_then(|m| m.get("username")).and_then(|x| x.as_str()).map(|s| s.to_string());
                AuthCheckResult::SignedIn(AuthUser { id, email, access_token: token, refresh_token: refresh, username: uname })
            } else {
                AuthCheckResult::SignedOut
            }
        }
        Ok(r) if r.status() >= 500 => AuthCheckResult::Unreachable,
        Ok(_) => {
            clear_session_cookie();
            AuthCheckResult::SignedOut
        }
        Err(e) => {
            if auth_service_unreachable(&e.to_string()) { AuthCheckResult::Unreachable } else { AuthCheckResult::Unreachable }
        }
    }
}

pub async fn sign_in_password(email: &str, password: &str) -> Result<AuthUser, String> {
    let (url, key) = config().ok_or_else(|| "Account service not configured.".to_string())?;
    let resp = Request::post(&format!("{url}/auth/v1/token?grant_type=password"))
        .header("apikey", &key)
        .json(&json!({"email": email, "password": password}))
        .map_err(|e| e.to_string())?
        .send().await
        .map_err(|e| e.to_string())?;
    let status = resp.status();
    let v: Value = resp.json().await.unwrap_or_else(|_| json!({}));
    if status >= 500 {
        return Err("The study-account service is not reachable right now. Please try again in a few minutes.".into());
    }
    if !(200..300).contains(&status) {
        let msg = v.get("error_description").or_else(|| v.get("msg")).and_then(|x| x.as_str()).unwrap_or("Incorrect email or password.");
        return Err(msg.to_string());
    }
    let token = v.get("access_token").and_then(|x| x.as_str()).ok_or("No session returned.")?.to_string();
    let refresh = v.get("refresh_token").and_then(|x| x.as_str()).map(|s| s.to_string());
    save_session_cookie(&token, refresh.as_deref());
    let u = v.get("user").cloned().unwrap_or_else(|| json!({}));
    Ok(AuthUser {
        id: u.get("id").and_then(|x| x.as_str()).unwrap_or("").to_string(),
        email: u.get("email").and_then(|x| x.as_str()).map(|s| s.to_string()),
        access_token: token,
        refresh_token: refresh,
        username: u.get("user_metadata").and_then(|m| m.get("username")).and_then(|x| x.as_str()).map(|s| s.to_string()),
    })
}

pub async fn sign_up(email: &str, password: &str, username: &str, redirect_to: &str) -> Result<Option<AuthUser>, String> {
    let (url, key) = config().ok_or_else(|| "Account service not configured.".to_string())?;
    let resp = Request::post(&format!("{url}/auth/v1/signup"))
        .header("apikey", &key)
        .json(&json!({
            "email": email,
            "password": password,
            "data": { "username": username },
            "gotrue_meta_security": {},
            "code_challenge": null,
            "redirect_to": redirect_to
        }))
        .map_err(|e| e.to_string())?
        .send().await
        .map_err(|e| e.to_string())?;
    let status = resp.status();
    let v: Value = resp.json().await.unwrap_or_else(|_| json!({}));
    if status >= 500 {
        return Err("The study-account service is not reachable right now. Please try again in a few minutes.".into());
    }
    if !(200..300).contains(&status) {
        let msg = v.get("msg").or_else(|| v.get("error_description")).and_then(|x| x.as_str()).unwrap_or("Could not create account.");
        return Err(msg.to_string());
    }
    if let Some(tok) = v.get("access_token").and_then(|x| x.as_str()) {
        let refresh = v.get("refresh_token").and_then(|x| x.as_str()).map(|s| s.to_string());
        save_session_cookie(tok, refresh.as_deref());
        let u = v.get("user").cloned().unwrap_or_else(|| json!({}));
        return Ok(Some(AuthUser {
            id: u.get("id").and_then(|x| x.as_str()).unwrap_or("").to_string(),
            email: u.get("email").and_then(|x| x.as_str()).map(|s| s.to_string()),
            access_token: tok.to_string(),
            refresh_token: refresh,
            username: Some(username.to_string()),
        }));
    }
    Ok(None) // Confirm-email required!
}

pub async fn sign_out(token: &str) {
    if let Some((url, key)) = config() {
        let _ = Request::post(&format!("{url}/auth/v1/logout"))
            .header("apikey", &key)
            .header("Authorization", &format!("Bearer {token}"))
            .send().await;
    }
    clear_session_cookie();
}

pub async fn rpc(name: &str, body: Value, token: Option<&str>) -> Result<Value, String> {
    let (url, key) = config().ok_or_else(|| "Service not configured".to_string())?;
    let mut req = Request::post(&format!("{url}/rest/v1/rpc/{name}")).header("apikey", &key);
    if let Some(t) = token {
        req = req.header("Authorization", &format!("Bearer {t}"));
    }
    let resp = req.json(&body).map_err(|e| e.to_string())?.send().await.map_err(|e| e.to_string())?;
    let status = resp.status();
    let v: Value = resp.json().await.unwrap_or_else(|_| json!(null));
    if !(200..300).contains(&status) {
        let msg = v.get("message").and_then(|x| x.as_str()).unwrap_or("Request failed");
        return Err(msg.to_string());
    }
    Ok(v)
}

pub async fn fetch_profile_username(user_id: &str, token: &str) -> Option<String> {
    let (url, key) = config()?;
    let resp = Request::get(&format!("{url}/rest/v1/profiles?select=username&user_id=eq.{user_id}&limit=1"))
        .header("apikey", &key)
        .header("Authorization", &format!("Bearer {token}"))
        .send().await.ok()?;
    let arr: Vec<Value> = resp.json().await.ok()?;
    arr.first()?.get("username")?.as_str().map(|s| s.to_string())
}

pub async fn sync_account_progress(user_id: &str, token: &str, local: &StoredState) -> Result<StoredState, String> {
    let (url, key) = config().ok_or("Not configured")?;
    let resp = Request::get(&format!("{url}/rest/v1/account_progress?select=state,revision&user_id=eq.{user_id}&limit=1"))
        .header("apikey", &key)
        .header("Authorization", &format!("Bearer {token}"))
        .send().await.map_err(|e| e.to_string())?;
    let rows: Vec<Value> = resp.json().await.unwrap_or_default();
    let (merged, next_rev, existed) = if let Some(row) = rows.first() {
        let remote: StoredState = serde_json::from_value(row.get("state").cloned().unwrap_or_else(|| json!({}))).unwrap_or_default();
        let rev = row.get("revision").and_then(|r| r.as_u64()).unwrap_or(1);
        (merge_progress(&remote, local), rev + 1, true)
    } else {
        (local.clone(), 1, false)
    };
    if existed {
        let _ = Request::patch(&format!("{url}/rest/v1/account_progress?user_id=eq.{user_id}"))
            .header("apikey", &key)
            .header("Authorization", &format!("Bearer {token}"))
            .json(&json!({"state": merged, "revision": next_rev}))
            .map_err(|e| e.to_string())?
            .send().await;
    } else {
        let _ = Request::post(&format!("{url}/rest/v1/account_progress"))
            .header("apikey", &key)
            .header("Authorization", &format!("Bearer {token}"))
            .json(&json!({"user_id": user_id, "state": merged, "revision": 1}))
            .map_err(|e| e.to_string())?
            .send().await;
    }
    // Sync lesson_notes ledger
    for (subject, note) in &merged.notes {
        let _ = Request::post(&format!("{url}/rest/v1/lesson_notes?on_conflict=user_id,subject"))
            .header("apikey", &key)
            .header("Authorization", &format!("Bearer {token}"))
            .header("Prefer", "resolution=merge-duplicates")
            .json(&json!({"user_id": user_id, "subject": subject, "note": note.text, "highlights": note.highlights}))
            .map_err(|e| e.to_string())?
            .send().await;
    }
    Ok(merged)
}

pub async fn rest_get(path_and_query: &str, token: Option<&str>) -> Result<Value, String> {
    let (url, key) = config().ok_or("Not configured")?;
    let mut req = Request::get(&format!("{url}/rest/v1/{path_and_query}")).header("apikey", &key);
    if let Some(t) = token { req = req.header("Authorization", &format!("Bearer {t}")); }
    let r = req.send().await.map_err(|e| e.to_string())?;
    r.json().await.map_err(|e| e.to_string())
}

pub async fn rest_upsert(table: &str, body: Value, token: &str) -> Result<(), String> {
    let (url, key) = config().ok_or("Not configured")?;
    let r = Request::post(&format!("{url}/rest/v1/{table}"))
        .header("apikey", &key)
        .header("Authorization", &format!("Bearer {token}"))
        .header("Prefer", "resolution=merge-duplicates")
        .json(&body).map_err(|e| e.to_string())?
        .send().await.map_err(|e| e.to_string())?;
    if r.ok() { Ok(()) } else { Err("Could not save.".into()) }
}

pub async fn rest_delete(path_and_query: &str, token: &str) -> Result<(), String> {
    let (url, key) = config().ok_or("Not configured")?;
    let r = Request::delete(&format!("{url}/rest/v1/{path_and_query}"))
        .header("apikey", &key)
        .header("Authorization", &format!("Bearer {token}"))
        .send().await.map_err(|e| e.to_string())?;
    if r.ok() { Ok(()) } else { Err("Could not delete.".into()) }
}
