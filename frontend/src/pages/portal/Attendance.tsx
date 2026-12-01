import { useEffect, useState } from "react";
import api from "../../api";
import type { PortalAttendanceItem, PortalHome } from "../../types";

export default function PortalAttendance() {
  const [home, setHome] = useState<PortalHome | null>(null);
  const [records, setRecords] = useState<PortalAttendanceItem[]>([]);

  useEffect(() => {
    api.get<PortalHome>("/me").then((r) => setHome(r.data)).catch(() => {});
    api.get<PortalAttendanceItem[]>("/me/attendance").then((r) => setRecords(r.data)).catch(() => {});
  }, []);

  const stats = home?.attendance_stats;

  return (
    <div>
      <div className="page-header"><h2>My Attendance</h2></div>

      {stats && (
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: "2rem", fontWeight: 700, color: "var(--primary)" }}>
            {stats.month_percent}%
          </div>
          <div style={{ color: "var(--muted)", fontSize: ".85rem", marginBottom: 14 }}>Attendance this month</div>
          <div className="portal-att-grid">
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--green)" }}>{stats.present}</div><div className="lbl">Present</div></div>
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--red)" }}>{stats.absent}</div><div className="lbl">Absent</div></div>
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--amber)" }}>{stats.late}</div><div className="lbl">Late</div></div>
            <div className="portal-att-cell"><div className="num" style={{ color: "var(--purple)" }}>{stats.excused}</div><div className="lbl">Excused</div></div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h3>History</h3>
        {records.length ? (
          <table>
            <thead><tr><th>Date</th><th>Event</th><th>Status</th><th>Remarks</th></tr></thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.event_start).toLocaleDateString()}</td>
                  <td>{r.event_title}</td>
                  <td><span className={`badge ${r.status === "present" ? "green" : r.status === "absent" ? "red" : r.status === "late" ? "" : "purple"}`}>{r.status}</span></td>
                  <td>{r.remarks ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ color: "var(--muted)", margin: 0 }}>No attendance records yet.</p>
        )}
      </div>
    </div>
  );
}
