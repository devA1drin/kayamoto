use http_body_util::BodyExt;
use kayamoto_api::{same_origin, verify_user, AuthStatus};
use kayamoto_shared::auth_paths::SERVICE_UNAVAILABLE_MESSAGE;
use serde::Deserialize;
use serde_json::{json, Value};
use std::time::Duration;
use http::StatusCode;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[derive(Deserialize)]
struct RunReq {
    language_id: u32,
    source_code: String,
    stdin: String,
    #[serde(default)]
    additional_files: Option<String>,
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    if !same_origin(&req) {
        return Ok(Response::builder().status(StatusCode::FORBIDDEN).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Invalid origin"}).to_string()))?);
    }
    match verify_user(&req).await {
        AuthStatus::Authenticated(_) => {}
        AuthStatus::Unauthenticated => {
            return Ok(Response::builder().status(StatusCode::UNAUTHORIZED).header("Content-Type", "application/json")
                .header("Cache-Control", "private, no-store")
                .body(ResponseBody::from(json!({"error":"Sign in before running code"}).to_string()))?);
        }
        AuthStatus::Unreachable => {
            return Ok(Response::builder().status(StatusCode::SERVICE_UNAVAILABLE).header("Content-Type", "application/json")
                .header("Cache-Control", "private, no-store")
                .body(ResponseBody::from(json!({"error": SERVICE_UNAVAILABLE_MESSAGE}).to_string()))?);
        }
    }
    let bytes = req.into_body().collect().await?.to_bytes();
    if bytes.len() > 300_000 {
        return Ok(Response::builder().status(StatusCode::PAYLOAD_TOO_LARGE).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Request too large"}).to_string()))?);
    }
    let Ok(data) = serde_json::from_slice::<RunReq>(&bytes) else {
        return Ok(Response::builder().status(StatusCode::BAD_REQUEST).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Invalid code request"}).to_string()))?);
    };
    if ![51, 62, 63, 71].contains(&data.language_id) || data.source_code.len() > 64_000 || data.stdin.len() > 64_000 {
        return Ok(Response::builder().status(StatusCode::BAD_REQUEST).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Invalid code request"}).to_string()))?);
    }
    let mut payload = json!({
        "language_id": data.language_id,
        "source_code": data.source_code,
        "stdin": data.stdin,
        "cpu_time_limit": 3,
        "wall_time_limit": 8,
        "memory_limit": 128000
    });
    if let Some(af) = data.additional_files {
        if af.len() > 150_000 || !af.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '+' | '/' | '=')) {
            return Ok(Response::builder().status(StatusCode::BAD_REQUEST).header("Content-Type", "application/json")
                .body(ResponseBody::from(json!({"error":"Invalid code request"}).to_string()))?);
        }
        payload["additional_files"] = Value::String(af);
    }
    let client = reqwest::Client::builder().timeout(Duration::from_secs(25)).build().unwrap();
    let Ok(up) = client.post("https://ce.judge0.com/submissions?base64_encoded=false&wait=true").json(&payload).send().await else {
        return Ok(Response::builder().status(StatusCode::BAD_GATEWAY).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Runner needs a working connection. Your saved code is unchanged."}).to_string()))?);
    };
    if !up.status().is_success() {
        return Ok(Response::builder().status(StatusCode::BAD_GATEWAY).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Shared runner unavailable. Your code is safe locally."}).to_string()))?);
    }
    let mut result: Value = up.json().await.unwrap_or_else(|_| json!({}));
    for _ in 0..8 {
        let sid = result.get("status").and_then(|s| s.get("id")).and_then(|v| v.as_u64()).unwrap_or(13);
        let tok = result.get("token").and_then(|v| v.as_str()).unwrap_or("");
        if sid > 2 || tok.len() < 20 || tok.len() > 80 { break; }
        tokio::time::sleep(Duration::from_millis(800)).await;
        if let Ok(r) = client.get(format!("https://ce.judge0.com/submissions/{tok}?base64_encoded=false")).send().await {
            if let Ok(v) = r.json::<Value>().await { result = v; }
        }
    }
    let trunc = |k: &str, max: usize| -> String {
        result.get(k).and_then(|v| v.as_str()).unwrap_or("").chars().take(max).collect()
    };
    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", "application/json")
        .header("Cache-Control", "private, no-store")
        .body(ResponseBody::from(json!({
            "stdout": trunc("stdout", 64000),
            "stderr": trunc("stderr", 64000),
            "compile_output": trunc("compile_output", 64000),
            "message": trunc("message", 1000),
            "status": result.get("status").cloned().unwrap_or_else(|| json!({"id":13,"description":"Runner unavailable"}))
        }).to_string()))?)
}
