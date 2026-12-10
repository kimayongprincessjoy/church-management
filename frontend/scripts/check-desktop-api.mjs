const value = process.env.VITE_API_BASE_URL?.trim();

if (!value) {
  console.error("Set VITE_API_BASE_URL to the deployed HTTPS API base URL ending in /api before building desktop installers.");
  process.exit(1);
}

let apiUrl;
try {
  apiUrl = new URL(value);
} catch {
  console.error("VITE_API_BASE_URL must be an absolute URL ending in /api.");
  process.exit(1);
}

const isLocalDevelopment =
  apiUrl.protocol === "http:" &&
  ["localhost", "127.0.0.1"].includes(apiUrl.hostname);
const apiPath = apiUrl.pathname.replace(/\/+$/, "");

if ((apiUrl.protocol !== "https:" && !isLocalDevelopment) || !apiPath.endsWith("/api")) {
  console.error("VITE_API_BASE_URL must use HTTPS and end in /api (HTTP is allowed for localhost development).");
  process.exit(1);
}

console.log(`Desktop build will use API: ${apiUrl.origin}${apiPath}`);
