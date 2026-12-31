use kayamoto_api::{verify_user, AuthStatus};
use kayamoto_shared::auth_paths::safe_next_path;
use http::StatusCode;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    let query = req.uri().query().unwrap_or("");
    let raw_next = url::form_urlencoded::parse(query.as_bytes())
        .find(|(k, _)| k == "next")
        .map(|(_, v)| v.into_owned());
    let next = safe_next_path(raw_next.as_deref());
    let encoded: String = url::form_urlencoded::byte_serialize(next.as_bytes()).collect();
    match verify_user(&req).await {
        AuthStatus::Authenticated(_) => {
            // Serve the compiled SPA shell for authenticated requests
            const INDEX_HTML: &str = include_str!("../dist/index.html");
            let html = INDEX_HTML.to_string();
            Ok(Response::builder()
                .status(StatusCode::OK)
                .header("Content-Type", "text/html; charset=utf-8")
                .header("Cache-Control", "private, no-store")
                .body(ResponseBody::from(html))?)
        }
        AuthStatus::Unauthenticated => Ok(Response::builder()
            .status(StatusCode::TEMPORARY_REDIRECT)
            .header("Location", format!("/account?next={encoded}"))
            .header("Cache-Control", "private, no-store")
            .body(ResponseBody::from(""))?),
        AuthStatus::Unreachable => Ok(Response::builder()
            .status(StatusCode::TEMPORARY_REDIRECT)
            .header("Location", format!("/account?next={encoded}&service=unavailable"))
            .header("Cache-Control", "private, no-store")
            .body(ResponseBody::from(""))?),
    }
}
