import { useRef, useState, type ReactNode } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth";
import BrandLogo from "../../components/BrandLogo";

const CONSOLE_NAV: { to: string; label: string; end?: boolean; icon: "overview" | "church" }[] = [
  { to: "/console", label: "Overview", end: true, icon: "overview" },
  { to: "/console/churches", label: "Churches", icon: "church" },
];

function ConsoleNavIcon({ name }: { name: "overview" | "church" | "logout" | "document" }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (name === "overview") {
    return <svg {...common}><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></svg>;
  }
  if (name === "church") {
    return <svg {...common}><path d="M3 21h18M5 21V10l7-6 7 6v11M9 21v-6h6v6M12 4V2m-2 2h4" /></svg>;
  }
  if (name === "logout") {
    return <svg {...common}><path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>;
  }
  return <svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></svg>;
}

export default function ConsoleLayout({ children }: { children?: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const accountMenu = useRef<HTMLDetailsElement>(null);

  if (user && user.role !== "system_admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="console-shell">
      <div className="console-body">
        {navOpen && <button className="console-nav-backdrop" aria-label="Close navigation" onClick={() => setNavOpen(false)} />}
        <nav id="console-navigation" className={`console-nav ${navOpen ? "is-open" : ""}`} aria-label="System Admin navigation">
          <Link className="console-nav-brand" to="/console" onClick={() => setNavOpen(false)}>
            <BrandLogo textColor="#fff" height={44} />
          </Link>
          <div className="console-nav-group">
            <div className="console-nav-section-label">MAIN</div>
            {CONSOLE_NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setNavOpen(false)} className={({ isActive }) => (isActive ? "active" : "")}>
                <ConsoleNavIcon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
          <div className="console-nav-footer">
            <button type="button" className="console-nav-logout" onClick={() => { logout(); navigate("/login"); }}>
              <ConsoleNavIcon name="logout" />
              <span>Log out</span>
            </button>
            <NavLink to="/privacy-policy" onClick={() => setNavOpen(false)}>
              <ConsoleNavIcon name="document" />
              <span>Privacy Policy</span>
            </NavLink>
            <NavLink to="/terms-of-service" onClick={() => setNavOpen(false)}>
              <ConsoleNavIcon name="document" />
              <span>Terms of Service</span>
            </NavLink>
          </div>
        </nav>
        <div className="console-main">
          <header className="console-header">
            <button
              type="button"
              className="console-menu-toggle"
              aria-label={navOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={navOpen}
              aria-controls="console-navigation"
              onClick={() => setNavOpen((open) => !open)}
            >
              <span aria-hidden="true">{navOpen ? "×" : "☰"}</span>
            </button>
            {location.pathname !== "/console" && (
              <button type="button" className="console-back-button" aria-label="Go back" title="Back" onClick={() => navigate(-1)}>
                <span aria-hidden="true">←</span>
              </button>
            )}
            <details className="console-account-menu" ref={accountMenu}>
              <summary className="console-account-trigger" aria-label="Open account menu">
                <span className="user-avatar">
                  {user?.profile_photo_url ? (
                    <img src={user.profile_photo_url} alt="" />
                  ) : (
                    user?.full_name?.charAt(0)?.toUpperCase() ?? "S"
                  )}
                </span>
                <span className="console-account-info">
                  <span className="user-name">{user?.full_name}</span>
                  <span className="user-role">System Admin</span>
                </span>
                <span className="console-account-chevron" aria-hidden="true">⌄</span>
              </summary>
              <div className="console-account-dropdown">
                <button type="button" onClick={() => { accountMenu.current?.removeAttribute("open"); navigate("/console/account"); }}>
                  My Account
                </button>
              </div>
            </details>
          </header>
          <main className="console-content">{children ?? <Outlet />}</main>
        </div>
      </div>
    </div>
  );
}
