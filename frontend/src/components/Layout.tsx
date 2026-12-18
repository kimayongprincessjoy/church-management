import { useRef, useState } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import BrandLogo from "./BrandLogo";
import { usePermissions } from "../permissions";

type IconName =
  | "dashboard"
  | "members"
  | "events"
  | "calendar"
  | "attendance"
  | "ministries"
  | "schedules"
  | "reports"
  | "church"
  | "users"
  | "console"
  | "logout"
  | "document";

interface NavItem {
  to: string;
  label: string;
  area: string;
  icon: IconName;
  adminOnly?: boolean;
  systemAdminOnly?: boolean;
}

const NAV: { section: string; items: NavItem[] }[] = [
  { section: "MAIN", items: [
    { to: "/", label: "Dashboard", area: "dashboard", icon: "dashboard" },
    { to: "/members", label: "Members", area: "members", icon: "members" },
    { to: "/events", label: "Events", area: "events", icon: "events" },
    { to: "/calendar", label: "Calendar", area: "events", icon: "calendar" },
    { to: "/attendance", label: "Attendance", area: "attendance", icon: "attendance" },
  ]},
  { section: "CHURCH MANAGEMENT", items: [
    { to: "/ministries", label: "Ministries", area: "ministries", icon: "ministries" },
    { to: "/schedules", label: "Schedules", area: "schedules", icon: "schedules" },
    { to: "/reports", label: "Reports", area: "reports", icon: "reports" },
  ]},
  { section: "SETTINGS", items: [
    { to: "/church", label: "Church Settings", area: "church_settings", icon: "church" },
    { to: "/users", label: "User Management", area: "user_accounts", icon: "users", adminOnly: true },
    { to: "/access", label: "Roles & Access", area: "roles_access", icon: "console", adminOnly: true },
    { to: "/console", label: "System Console", area: "roles_access", icon: "console", systemAdminOnly: true },
  ]},
];

function NavIcon({ name }: { name: IconName }) {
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

  switch (name) {
    case "dashboard":
      return <svg {...common}><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></svg>;
    case "members":
      return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case "events":
    case "calendar":
      return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" />{name === "calendar" && <path d="m9 16 2 2 4-4" />}</svg>;
    case "attendance":
      return <svg {...common}><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5V3h6v1.5M9 12h6M9 16h3m2-1 1.5 1.5L20 12" /></svg>;
    case "ministries":
      return <svg {...common}><path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 10h.01M15 10h.01" /></svg>;
    case "schedules":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "reports":
      return <svg {...common}><path d="M3 3v18h18M8 16v-4M13 16V7M18 16v-7" /></svg>;
    case "church":
      return <svg {...common}><path d="M3 21h18M5 21V10l7-6 7 6v11M9 21v-6h6v6M12 4V2m-2 2h4" /></svg>;
    case "users":
      return <svg {...common}><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 11a3 3 0 1 0 0-6M18 14a5 5 0 0 1 3 5v1" /></svg>;
    case "console":
      return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.2 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.2a7 7 0 0 1-.1 1.8Z" /></svg>;
    case "logout":
      return <svg {...common}><path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>;
    case "document":
      return <svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></svg>;
  }
}

const ROUTE_AREA: [string, string][] = [
  ["/members", "members"],
  ["/events", "events"],
  ["/calendar", "events"],
  ["/attendance", "attendance"],
  ["/checkin", "attendance"],
  ["/ministries", "ministries"],
  ["/schedules", "schedules"],
  ["/reports", "reports"],
  ["/church", "church_settings"],
  ["/users", "user_accounts"],
  ["/access", "roles_access"],
  ["/console", "roles_access"],
];

export default function Layout({ children }: { children?: React.ReactNode }) {
  const { user, church, logout } = useAuth();
  const { can } = usePermissions();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const accountMenu = useRef<HTMLDetailsElement>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/members?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const currentArea =
    location.pathname === "/dashboard" ? "dashboard" : ROUTE_AREA.find(([p]) => location.pathname.startsWith(p))?.[1];
  const denied = !!currentArea && !can(currentArea);
  const roleLabel = user?.role?.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  const isChurchAdminOverview = user?.role === "church_admin" && location.pathname === "/dashboard";

  if (
    user?.role === "system_admin" &&
    !church &&
    !["/account", "/privacy-policy", "/terms-of-service"].includes(location.pathname)
  ) {
    return <Navigate to="/console" replace />;
  }

  return (
    <div className={`app-shell ${isChurchAdminOverview ? "overview-shell" : ""}`}>
      <aside className={`sidebar ${sidebarOpen ? "open" : ""} ${sidebarCollapsed ? "collapsed" : ""}`}>
        {!sidebarCollapsed && (
          <div className="brand" style={{ alignItems: "center", textAlign: "center" }}>
            <BrandLogo textColor="#fff" height={44} className="brand-logo" />
          </div>
        )}
        <nav>
          {NAV.map((group) => {
            const items = group.items.filter(
              (item) =>
                can(item.area) &&
                (!item.adminOnly || ["church_admin", "system_admin"].includes(user?.role ?? "")) &&
                (!item.systemAdminOnly || user?.role === "system_admin")
            );
            if (!items.length) return null;
            return (
              <div key={group.section} className="nav-section">
                {!sidebarCollapsed && <div className="nav-section-label">{group.section}</div>}
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                    onClick={() => setSidebarOpen(false)}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <NavIcon name={item.icon} />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <button
            className="nav-link sidebar-logout"
            onClick={handleLogout}
            title={sidebarCollapsed ? "Log out" : undefined}
          >
            <NavIcon name="logout" />
            {!sidebarCollapsed && <span>Log out</span>}
          </button>
          <div className="sidebar-legal-links">
            <NavLink to="/privacy-policy" title={sidebarCollapsed ? "Privacy Policy" : undefined}>
              <NavIcon name="document" />
              {!sidebarCollapsed && "Privacy Policy"}
            </NavLink>
            <NavLink to="/terms-of-service" title={sidebarCollapsed ? "Terms of Service" : undefined}>
              <NavIcon name="document" />
              {!sidebarCollapsed && "Terms of Service"}
            </NavLink>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="sidebar-toggle"
              onClick={() => {
                if (window.innerWidth <= 860) {
                  setSidebarOpen(!sidebarOpen);
                } else {
                  setSidebarCollapsed(!sidebarCollapsed);
                }
              }}
              aria-label="Toggle sidebar"
              aria-expanded={window.innerWidth <= 860 ? sidebarOpen : !sidebarCollapsed}
              title="Toggle menu"
            >
              <span className="hamburger-icon" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
            {location.pathname !== "/dashboard" && (
              <button
                className="sidebar-toggle back-button"
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                title="Back"
              >
                <span aria-hidden="true">←</span>
              </button>
            )}
            <form className="search-bar" onSubmit={handleSearch}>
              <input
                type="text"
                placeholder="Search members or events…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="search-btn">Search</button>
            </form>
          </div>
          <div className="topbar-right">
            {user?.role === "system_admin" && (
              <button className="btn btn-ghost btn-sm" onClick={() => navigate("/console")}>
                System Console · {church?.name}
              </button>
            )}
            {isChurchAdminOverview ? (
              <details className="console-account-menu" ref={accountMenu}>
                <summary className="console-account-trigger" aria-label="Open account menu">
                  <span className="user-avatar">
                    {user?.profile_photo_url ? (
                      <img src={user.profile_photo_url} alt="" />
                    ) : (
                      user?.full_name?.charAt(0)?.toUpperCase() ?? "U"
                    )}
                  </span>
                  <span className="console-account-info">
                    <span className="user-name">{user?.full_name}</span>
                    <span className="user-role">{roleLabel}</span>
                  </span>
                  <span className="console-account-chevron" aria-hidden="true">⌄</span>
                </summary>
                <div className="console-account-dropdown">
                  <button type="button" onClick={() => { accountMenu.current?.removeAttribute("open"); navigate("/account"); }}>
                    My Account
                  </button>
                </div>
              </details>
            ) : (
              <div className="user-profile" style={{ cursor: "pointer" }} onClick={() => navigate("/account")} title="My account">
                <div className="user-avatar">
                  {user?.profile_photo_url ? (
                    <img src={user.profile_photo_url} alt="" />
                  ) : (
                    user?.full_name?.charAt(0)?.toUpperCase() ?? "U"
                  )}
                </div>
                <div className="user-info">
                  <span className="user-name">{user?.full_name}</span>
                  <span className="user-role">{roleLabel}</span>
                </div>
              </div>
            )}
          </div>
        </header>
        <main className="content">
          {denied ? (
            <div className="empty-state">
              <p>You don't have access to this section.</p>
            </div>
          ) : (
            children ?? <Outlet />
          )}
        </main>
      </div>
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
}

export function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
