import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import type { User } from "../../types";

export default function ConsoleOverview() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    api.get<User[]>("/users").then((r) => setUsers(r.data)).catch(() => {});
  }, []);

  const count = (role: string) => users.filter((u) => u.role === role).length;
  const stats = [
    { label: "Total users", value: users.length },
    { label: "Active accounts", value: users.filter((u) => u.is_active).length },
    { label: "Super admins", value: count("super_admin") },
    { label: "Admins", value: users.filter((u) => ["pastor", "secretary", "ministry_leader"].includes(u.role)).length },
    { label: "Attendance checkers", value: count("attendance_checker") },
    { label: "Members", value: count("member") },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Overview</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>Accounts and system settings at a glance</p>
        </div>
      </div>
      <div className="console-stat-grid">
        {stats.map((s) => (
          <div className="console-stat" key={s.label}>
            <div className="num">{s.value}</div>
            <div className="lbl">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Add a user</h3>
          <p style={{ color: "var(--muted)", fontSize: ".9rem" }}>Create an admin or attendance checker</p>
          <button className="btn btn-primary btn-sm" onClick={() => navigate("/console/users")}>Go to User Accounts →</button>
        </div>
        <div className="card">
          <h3>Set role access</h3>
          <p style={{ color: "var(--muted)", fontSize: ".9rem" }}>Choose what each role can open</p>
          <button className="btn btn-primary btn-sm" onClick={() => navigate("/console/access")}>Go to Roles &amp; Access →</button>
        </div>
        <div className="card">
          <h3>Church settings</h3>
          <p style={{ color: "var(--muted)", fontSize: ".9rem" }}>Update the church profile</p>
          <button className="btn btn-primary btn-sm" onClick={() => navigate("/console/church")}>Go to Church Settings →</button>
        </div>
      </div>
    </div>
  );
}
