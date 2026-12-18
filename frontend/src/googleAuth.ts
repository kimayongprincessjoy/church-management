import { isDesktopApp } from "./platform";

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? "";

/** Google sign-in only works in the desktop app and only when a client ID was set at build time. */
export const googleEnabled = (): boolean => isDesktopApp() && CLIENT_ID.length > 0;

export type GoogleCodeResult = { code: string; code_verifier: string; redirect_uri: string };

function base64Url(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomString(len = 32): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(len)));
}

/**
 * Opens the system browser for Google sign-in (authorization code + PKCE) and waits for the
 * desktop app (Rust `google_oauth` command) to receive the redirect on a local port.
 */
export async function requestGoogleCode(): Promise<GoogleCodeResult> {
  const tauri = (window as any).__TAURI_INTERNALS__;
  if (!tauri?.invoke) throw new Error("Google sign-in is only available in the desktop app");

  const verifier = randomString(48);
  const challenge = base64Url(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))),
  );
  const state = randomString(16);
  const url =
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    [
      `client_id=${encodeURIComponent(CLIENT_ID)}`,
      "redirect_uri={REDIRECT}",
      "response_type=code",
      `scope=${encodeURIComponent("openid email profile")}`,
      `code_challenge=${challenge}`,
      "code_challenge_method=S256",
      `state=${state}`,
      "prompt=select_account",
    ].join("&");

  const result = (await tauri.invoke("google_oauth", { url })) as {
    code: string;
    state: string;
    redirect_uri: string;
  };
  if (result.state !== state) throw new Error("Google sign-in was interrupted. Please try again.");
  return { code: result.code, code_verifier: verifier, redirect_uri: result.redirect_uri };
}
