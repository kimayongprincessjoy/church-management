use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::process::Command;
use std::time::{Duration, Instant};

const PAGE_DONE: &str = "<!doctype html><meta charset=\"utf-8\"><title>Churchgate</title>\
<body style=\"font-family:system-ui,sans-serif;text-align:center;padding:72px 16px\">\
<h2>You're signed in</h2><p>You can close this tab and return to Churchgate.</p></body>";

const PAGE_FAILED: &str = "<!doctype html><meta charset=\"utf-8\"><title>Churchgate</title>\
<body style=\"font-family:system-ui,sans-serif;text-align:center;padding:72px 16px\">\
<h2>Google sign-in was cancelled</h2><p>You can close this tab and return to Churchgate.</p></body>";

#[derive(serde::Serialize)]
struct OAuthResult {
  code: String,
  state: String,
  redirect_uri: String,
}

fn percent_decode(input: &str) -> String {
  let bytes = input.as_bytes();
  let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
  let mut i = 0;
  while i < bytes.len() {
    if bytes[i] == b'%' && i + 2 < bytes.len() {
      let decoded = std::str::from_utf8(&bytes[i + 1..i + 3])
        .ok()
        .and_then(|hex| u8::from_str_radix(hex, 16).ok());
      if let Some(byte) = decoded {
        out.push(byte);
        i += 3;
        continue;
      }
    }
    out.push(if bytes[i] == b'+' { b' ' } else { bytes[i] });
    i += 1;
  }
  String::from_utf8_lossy(&out).into_owned()
}

fn query_param(query: &str, key: &str) -> Option<String> {
  query.split('&').find_map(|pair| {
    let (k, v) = pair.split_once('=').unwrap_or((pair, ""));
    if k == key { Some(percent_decode(v)) } else { None }
  })
}

fn open_browser(url: &str) -> Result<(), String> {
  #[cfg(target_os = "windows")]
  let result = Command::new("rundll32").args(["url.dll,FileProtocolHandler", url]).spawn();
  #[cfg(target_os = "macos")]
  let result = Command::new("open").arg(url).spawn();
  #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
  let result = Command::new("xdg-open").arg(url).spawn();
  result.map(|_| ()).map_err(|e| format!("Could not open the browser: {e}"))
}

fn read_request_target(stream: &mut TcpStream) -> Option<String> {
  let mut buf = [0u8; 4096];
  let n = stream.read(&mut buf).ok()?;
  let text = String::from_utf8_lossy(&buf[..n]).into_owned();
  let line = text.lines().next()?;
  let mut parts = line.split_whitespace();
  parts.next()?;
  parts.next().map(|target| target.to_string())
}

fn respond(stream: &mut TcpStream, status: &str, body: &str) {
  let response = format!(
    "HTTP/1.1 {}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
    status,
    body.len(),
    body
  );
  let _ = stream.write_all(response.as_bytes());
  let _ = stream.flush();
}

/// Opens `url_template` in the system browser (with `{REDIRECT}` replaced by a loopback address),
/// then waits for Google to redirect back with the authorization code.
fn run_oauth(url_template: String) -> Result<OAuthResult, String> {
  if !url_template.starts_with("https://accounts.google.com/") {
    return Err("Unsupported sign-in address".to_string());
  }
  let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
  let port = listener.local_addr().map_err(|e| e.to_string())?.port();
  listener.set_nonblocking(true).map_err(|e| e.to_string())?;

  let redirect_uri = format!("http://127.0.0.1:{}", port);
  let encoded = redirect_uri.replace(':', "%3A").replace('/', "%2F");
  let url = url_template.replace("{REDIRECT}", &encoded);
  open_browser(&url)?;

  let deadline = Instant::now() + Duration::from_secs(300);
  while Instant::now() < deadline {
    match listener.accept() {
      Ok((mut stream, _)) => {
        let _ = stream.set_nonblocking(false);
        let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
        let Some(target) = read_request_target(&mut stream) else {
          continue;
        };
        let query = target.split_once('?').map(|(_, q)| q).unwrap_or("");
        if let Some(reason) = query_param(query, "error") {
          respond(&mut stream, "200 OK", PAGE_FAILED);
          return Err(format!("Google sign-in was cancelled ({})", reason));
        }
        if let (Some(code), Some(state)) = (query_param(query, "code"), query_param(query, "state")) {
          respond(&mut stream, "200 OK", PAGE_DONE);
          return Ok(OAuthResult { code, state, redirect_uri });
        }
        respond(&mut stream, "404 Not Found", "Not found");
      }
      Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
        std::thread::sleep(Duration::from_millis(150));
      }
      Err(e) => return Err(e.to_string()),
    }
  }
  Err("Google sign-in timed out. Please try again.".to_string())
}

#[tauri::command]
async fn google_oauth(url: String) -> Result<OAuthResult, String> {
  tauri::async_runtime::spawn_blocking(move || run_oauth(url))
    .await
    .map_err(|e| e.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![google_oauth])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
