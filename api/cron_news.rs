use kayamoto_api::{fetch_news_report, keep_account_service_awake};
use serde_json::json;
use http::StatusCode;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    let expected = std::env::var("CRON_SECRET").unwrap_or_default();
    let got = req.headers().get("authorization").and_then(|v| v.to_str().ok()).unwrap_or("");
    if expected.is_empty() || got != format!("Bearer {expected}") {
        return Ok(Response::builder()
            .status(StatusCode::UNAUTHORIZED)
            .header("Content-Type", "application/json")
            .header("Cache-Control", "no-store")
            .body(ResponseBody::from(json!({"error":"Unauthorized"}).to_string()))?);
    }
    let report = fetch_news_report().await;
    let supabase = keep_account_service_awake().await;
    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", "application/json")
        .header("Cache-Control", "no-store")
        .body(ResponseBody::from(json!({
            "checkedAt": report.checked_at,
            "items": report.items.len(),
            "supabase": supabase
        }).to_string()))?)
}
