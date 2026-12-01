import { Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth";

const CONSOLE_NAV = [
  { to: "/console", label: "Overview", end: true },
  { to: "/console/users", label: "User Accounts" },
  { to: "/console/access", label: "Roles & Access" },
  { to: "/console/church", label: "Church Settings" },
];

export default function ConsoleLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (user && user.role !== "super_admin") {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="console-shell">
      <header className="console-header">
        <div className="console-title">
          Churchgate · Super Admin
          <small>System control console</small>
        </div>
        <div className="user-profile">
          <div className="user-avatar">{user?.full_name?.charAt(0)?.toUpperCase() ?? "S"}</div>
          <div className="user-info">
            <span className="user-name">{user?.full_name}</span>
            <span className="user-role">Super Admin</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate("/login"); }}>
            Log out
          </button>
        </div>
      </header>
      <div className="console-body">
        <nav className="console-nav">
          {CONSOLE_NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? "active" : "")}>
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/" className="" style={{ marginTop: 12, color: "var(--muted)", fontSize: ".82rem" }}>
            Back to church app
          </NavLink>
        </nav>
        <main className="console-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
