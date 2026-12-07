import { useState } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import logo from "../assets/logo.png";
import { usePermissions } from "../permissions";

interface NavItem { to: string; label: string; area: string; superAdminOnly?: boolean }

const NAV: { section: string; items: NavItem[] }[] = [
  { section: "MAIN", items: [
    { to: "/", label: "Dashboard", area: "dashboard" },
    { to: "/members", label: "Members", area: "members" },
    { to: "/events", label: "Events", area: "events" },
    { to: "/calendar", label: "Calendar", area: "events" },
    { to: "/attendance", label: "Attendance", area: "attendance" },
  ]},
  { section: "CHURCH MANAGEMENT", items: [
    { to: "/ministries", label: "Ministries", area: "ministries" },
    { to: "/schedules", label: "Schedules", area: "schedules" },
    { to: "/reports", label: "Reports", area: "reports" },
  ]},
  { section: "SETTINGS", items: [
    { to: "/church", label: "Church Settings", area: "church_settings" },
    { to: "/users", label: "User Management", area: "user_accounts", superAdminOnly: true },
    { to: "/console", label: "System Console", area: "roles_access", superAdminOnly: true },
  ]},
];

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
  ["/console", "roles_access"],
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { can } = usePermissions();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/members?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const currentArea =
    location.pathname === "/" ? "dashboard" : ROUTE_AREA.find(([p]) => location.pathname.startsWith(p))?.[1];
  const denied = !!currentArea && !can(currentArea);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""} ${sidebarCollapsed ? "collapsed" : ""}`}>
        {!sidebarCollapsed && (
          <div className="brand" style={{ alignItems: "center", textAlign: "center" }}>
            <img src={logo} alt="Churchgate" style={{ width: 96, height: 96, borderRadius: 16 }} />
          </div>
        )}
        <nav>
          {NAV.map((group) => {
            const items = group.items.filter(
              (item) =>
                can(item.area) &&
                (!item.superAdminOnly || user?.role === "super_admin")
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
                    {!sidebarCollapsed && item.label}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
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
            <div className="user-profile" style={{ cursor: "pointer" }} onClick={() => navigate("/account")} title="My account">
              <div className="user-avatar">
                {user?.full_name?.charAt(0)?.toUpperCase() ?? "U"}
              </div>
              <div className="user-info">
                <span className="user-name">{user?.full_name}</span>
                <span className="user-role">{user?.role?.replace(/_/g, " ")}</span>
              </div>
              <span className="role-badge">{user?.role?.replace(/_/g, " ")}</span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="content">
          {denied ? (
            <div className="empty-state">
              <p>You don't have access to this section.</p>
            </div>
          ) : (
            <Outlet />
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
