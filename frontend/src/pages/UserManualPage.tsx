import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import logoBeside from "../assets/churchgate-logo-beside.png";
import "./DownloadPage.css";

type Theme = "dark" | "light";

function initialTheme(): Theme {
  const saved = localStorage.getItem("churchgate-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export default function UserManualPage() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    localStorage.setItem("churchgate-theme", theme);
  }, [theme]);

  return (
    <div className="download-page manual-page" data-theme={theme}>
      <div className="download-header-shell">
        <header className="download-header">
          <Link className="download-brand" to="/download" aria-label="Churchgate home">
            <img className="download-header-logo" src={logoBeside} alt="Churchgate" />
          </Link>
          <nav className="download-nav" aria-label="Main navigation">
            <Link to="/download">Home</Link>
            <Link to="/download#how-it-works">How it works</Link>
            <Link to="/manual">User manual</Link>
          </nav>
          <div className="download-header-actions">
            <button
              className="theme-toggle"
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              aria-pressed={theme === "light"}
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
            <Link className="download-register-link" to="/setup?mode=register">
              Register a church
            </Link>
            <Link className="download-header-download" to="/download#desktop">
              Download
            </Link>
          </div>
        </header>
      </div>

      <main>
        <span className="download-eyebrow"><span /> USER MANUAL</span>
        <h1>Churchgate user manual</h1>
        <p className="manual-intro">
          A simple guide to installing the desktop app and getting your church workspace ready.
        </p>

        <section className="manual-section">
          <h2>1. Download and install</h2>
          <p>Choose the installer for your operating system from the download page.</p>
          <ol>
            <li>Windows: run the downloaded <strong>.exe</strong> or <strong>.msi</strong> installer.</li>
            <li>macOS: open the downloaded <strong>.dmg</strong> and drag Churchgate to Applications.</li>
          </ol>
        </section>

        <section className="manual-section">
          <h2>2. Open and register</h2>
          <p>Launch Churchgate, then register a church or sign in with an existing account.</p>
          <ol>
            <li>Register a church to create the first Church Admin account.</li>
            <li>Use the invite or login details provided by your church administrator for existing churches.</li>
          </ol>
        </section>

        <section className="manual-section">
          <h2>3. Manage your church</h2>
          <p>Use the main navigation to organize the day-to-day work of your church.</p>
          <ol>
            <li>Add members and keep profiles current.</li>
            <li>Create services, events, schedules, and ministries.</li>
            <li>Record attendance and review reports.</li>
          </ol>
        </section>

        <Link className="manual-back-link" to="/download">← Back to downloads</Link>
      </main>
    </div>
  );
}
