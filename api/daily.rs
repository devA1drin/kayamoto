use http_body_util::BodyExt;
use kayamoto_api::{same_origin, verify_user, AuthStatus};
use kayamoto_shared::auth_paths::SERVICE_UNAVAILABLE_MESSAGE;
use kayamoto_shared::features::{daily_question, manila_day_from_ms};
use serde::Deserialize;
use serde_json::json;
use http::StatusCode;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[derive(Deserialize)]
struct DailyPayload { day: String, answer: usize }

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
                .body(ResponseBody::from(json!({"error":"Sign in required"}).to_string()))?);
        }
        AuthStatus::Unreachable => {
            return Ok(Response::builder().status(StatusCode::SERVICE_UNAVAILABLE).header("Content-Type", "application/json")
                .header("Cache-Control", "private, no-store")
                .body(ResponseBody::from(json!({"error": SERVICE_UNAVAILABLE_MESSAGE}).to_string()))?);
        }
    }
    let bytes = req.into_body().collect().await?.to_bytes();
    let Ok(data) = serde_json::from_slice::<DailyPayload>(&bytes) else {
        return Ok(Response::builder().status(StatusCode::BAD_REQUEST).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Invalid answer"}).to_string()))?);
    };
    let today = manila_day_from_ms(chrono::Utc::now().timestamp_millis() as f64);
    let q = daily_question(&today);
    if data.day != today || data.answer >= q.choices.len() {
        return Ok(Response::builder().status(StatusCode::BAD_REQUEST).header("Content-Type", "application/json")
            .body(ResponseBody::from(json!({"error":"Reload today’s question"}).to_string()))?);
    }
    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", "application/json")
        .header("Cache-Control", "private, no-store")
        .body(ResponseBody::from(json!({"correct": data.answer == q.answer}).to_string()))?)
}
