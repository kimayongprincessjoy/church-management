import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const activeChurchId = sessionStorage.getItem("activeChurchId");
  if (activeChurchId) config.headers["X-Church-ID"] = activeChurchId;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      if (location.pathname !== "/login") location.href = "/login";
    }
    return Promise.reject(err);
  }
);

/** Uploaded files are served by the backend; in the desktop app that is a different origin than the page. */
export function assetUrl<T extends string | null | undefined>(url: T): T | string {
  if (!url || !url.startsWith("/")) return url;
  const base = import.meta.env.VITE_API_BASE_URL;
  if (!base || !/^https?:\/\//i.test(base)) return url;
  return new URL(url, base).href;
}

export function errMsg(err: any, fallback = "Request failed"): string {
  const d = err?.response?.data?.detail;
  if (!d) return fallback;
  if (typeof d === "string") return d;
  if (Array.isArray(d))
    return d.map((x: any) => x?.msg ?? JSON.stringify(x)).join("; ") || fallback;
  return fallback;
}

export default api;
