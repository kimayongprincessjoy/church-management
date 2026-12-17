import type { ReactNode } from "react";
import { Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth";

const PORTAL_NAV = [
  { to: "/portal", label: "Home", end: true },
  { to: "/portal/events", label: "Events" },
  { to: "/portal/attendance", label: "Attendance" },
  { to: "/portal/profile", label: "Profile" },
];

const VERSES = [
  "Let us not give up meeting together. — Hebrews 10:25",
  "Where two or three gather in my name, there am I with them. — Matthew 18:20",
  "Be devoted to one another in love. — Romans 12:10",
];

export function portalVerse() {
  return VERSES[Math.floor(Math.random() * VERSES.length)];
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function PortalLayout({ children }: { children?: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (user && user.role !== "member") {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="portal-shell">
      <header className="portal-topbar">
        <div className="portal-brand">
          Churchgate
          <small>Member Portal</small>
        </div>
        <div className="portal-user">
          <div className="portal-avatar">
            {user?.profile_photo_url ? (
              <img src={user.profile_photo_url} alt="" />
            ) : (
              user?.full_name?.charAt(0)?.toUpperCase() ?? "M"
            )}
          </div>
          <button
            className="btn btn-ghost btn-sm"
            style={{ color: "#fff", borderColor: "rgba(255,255,255,0.4)" }}
            onClick={() => { logout(); navigate("/login"); }}
          >
            Log out
          </button>
        </div>
      </header>
      <main className="portal-content">
        {children ?? <Outlet />}
      </main>
      <nav className="portal-bottomnav">
        {PORTAL_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
