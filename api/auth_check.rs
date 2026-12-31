use kayamoto_api::{verify_user, AuthStatus};
use kayamoto_shared::auth_paths::SERVICE_UNAVAILABLE_MESSAGE;
use serde_json::json;
use http::StatusCode;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    match verify_user(&req).await {
        AuthStatus::Authenticated(_) => Ok(Response::builder().status(StatusCode::OK).header("Content-Type", "application/json")
            .header("Cache-Control", "private, no-store")
            .body(ResponseBody::from(json!({"authenticated": true}).to_string()))?),
        AuthStatus::Unauthenticated => Ok(Response::builder().status(StatusCode::UNAUTHORIZED).header("Content-Type", "application/json")
            .header("Cache-Control", "private, no-store")
            .body(ResponseBody::from(json!({"authenticated": false}).to_string()))?),
        AuthStatus::Unreachable => Ok(Response::builder().status(StatusCode::SERVICE_UNAVAILABLE).header("Content-Type", "application/json")
            .header("Cache-Control", "private, no-store")
            .body(ResponseBody::from(json!({"authenticated": false, "error": SERVICE_UNAVAILABLE_MESSAGE}).to_string()))?),
    }
}
