import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import { greeting, portalVerse } from "./PortalLayout";
import type { PortalHome } from "../../types";

export default function PortalHomePage() {
  const navigate = useNavigate();
  const [home, setHome] = useState<PortalHome | null>(null);

  useEffect(() => {
    api.get<PortalHome>("/me").then((r) => setHome(r.data)).catch(() => {});
  }, []);

  const firstName = home?.member.full_name.split(" ")[0] ?? "";
  const stats = home?.attendance_stats;

  return (
    <div>
      <div className="portal-hello">
        <h1>{greeting()}, {firstName}!</h1>
        <p>Welcome back to church.</p>
        <div className="portal-verse">{portalVerse()}</div>
      </div>

      {stats && stats.total > 0 && (
        <div className="portal-card">
          <h3>My attendance this month</h3>
          <div className="portal-att-grid">
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--green)" }}>{stats.present}</div><div className="lbl">Present</div></div>
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--red)" }}>{stats.absent}</div><div className="lbl">Absent</div></div>
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--amber)" }}>{stats.late}</div><div className="lbl">Late</div></div>
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--purple)" }}>{stats.excused}</div><div className="lbl">Excused</div></div>
          </div>
          <div style={{ textAlign: "center", fontWeight: 700, color: "var(--primary)", fontSize: "1.3rem" }}>
            {stats.month_percent}% attendance
          </div>
        </div>
      )}

      <div className="portal-actions">
        <button className="btn btn-primary" onClick={() => navigate("/portal/events")}>View events</button>
        <button className="btn btn-ghost" onClick={() => navigate("/portal/attendance")}>My attendance</button>
      </div>

      <div className="portal-card">
        <h3>Upcoming activities</h3>
        {home?.upcoming_events?.length ? (
          home.upcoming_events.slice(0, 6).map((e) => {
            const d = new Date(e.start_at);
            return (
              <div className="portal-item" key={e.id}>
                <div className="event-date">
                  <div className="day">{d.getDate()}</div>
                  <div className="month">{d.toLocaleString("default", { month: "short" })}</div>
                </div>
                <div className="event-info">
                  <div className="event-name">{e.title}</div>
                  <div className="event-meta">
                    <span>{d.toLocaleDateString("default", { weekday: "short" })}</span>
                    <span>{d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    {e.venue && <span>• {e.venue}</span>}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <p style={{ color: "var(--muted)", margin: 0 }}>No upcoming activities yet.</p>
        )}
      </div>

      <div className="portal-card">
        <h3>My ministries</h3>
        {home?.ministries?.length ? (
          home.ministries.map((m) => (
            <div className="portal-item" key={m.id}>
              <div className="event-info">
                <div className="event-name">{m.name}</div>
                {m.schedule_info && <div className="event-meta"><span>{m.schedule_info}</span></div>}
              </div>
              <span className="badge blue">{m.member_count} members</span>
            </div>
          ))
        ) : (
          <p style={{ color: "var(--muted)", margin: 0 }}>You haven't been added to a ministry yet.</p>
        )}
      </div>
    </div>
  );
}
