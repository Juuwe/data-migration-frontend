use reqwest::{
    header::{HeaderValue, COOKIE, SET_COOKIE},
    redirect::Policy,
    Client, Url,
};
use std::time::Duration;
use tauri::{async_runtime::Mutex, State};

struct FeedClient {
    http: Client,
    session: Mutex<Option<(Url, HeaderValue)>>,
}

#[tauri::command]
async fn load_feed(
    client: State<'_, FeedClient>,
    api_base: String,
    id: Option<u64>,
    next: bool,
) -> Result<serde_json::Value, String> {
    let url = Url::parse(&api_base)
        .and_then(|base| base.join("/api/methods/feed"))
        .map_err(|error| error.to_string())?;
    let mut session = client.session.lock().await;
    let mut request_url = url.clone();
    if let Some(id) = id {
        request_url.query_pairs_mut().append_pair("id", &id.to_string());
    }
    if next {
        request_url.query_pairs_mut().append_pair("next", "true");
    }
    let mut request = client.http.get(request_url);
    if let Some((endpoint, cookie)) = session.as_ref() {
        if endpoint == &url {
            request = request.header(COOKIE, cookie);
        }
    }
    let response = request
        .send()
        .await
        .and_then(|response| response.error_for_status())
        .map_err(|error| error.to_string())?;

    if let Some(cookie) = response
        .headers()
        .get_all(SET_COOKIE)
        .iter()
        .filter_map(|header| header.to_str().ok())
        .filter_map(|header| header.split(';').next())
        .find(|cookie| cookie.starts_with("data_migration_feed_session="))
        .and_then(|cookie| HeaderValue::from_str(cookie).ok())
    {
        *session = Some((url, cookie));
    }

    response.json().await.map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(FeedClient {
            http: Client::builder()
                .timeout(Duration::from_secs(6))
                .redirect(Policy::none())
                .build()
                .expect("failed to initialize the feed HTTP client"),
            session: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![load_feed])
        .run(tauri::generate_context!())
        .expect("error while running native application");
}
