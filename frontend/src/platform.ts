/**
 * Detects whether the frontend is running inside the Tauri desktop app
 * rather than in a standard web browser (the public download website).
 */
export function isDesktopApp(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "__TAURI_INTERNALS__" in window ||
    "__TAURI__" in window ||
    import.meta.env.VITE_DESKTOP_APP === "true"
  );
}
