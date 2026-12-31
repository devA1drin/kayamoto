use kayamoto_api::fetch_news_report;
use http::StatusCode;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(_req: Request) -> Result<Response<ResponseBody>, Error> {
    let report = fetch_news_report().await;
    let body = serde_json::to_string(&report)?;
    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", "application/json")
        .header("Cache-Control", "public, s-maxage=10800, stale-while-revalidate=3600")
        .header("Vercel-CDN-Cache-Control", "public, s-maxage=10800, stale-while-revalidate=3600")
        .body(ResponseBody::from(body))?)
}
