import { type FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errMsg } from "../../api";
import { useAuth } from "../../auth";
import Account from "../Account";
import type { Member } from "../../types";

export default function PortalProfile() {
  const { user, church, logout } = useAuth();
  const navigate = useNavigate();
  const [member, setMember] = useState<Member | null>(null);
  const [form, setForm] = useState({ first_name: "", last_name: "", phone: "", email: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get<{ member: Member }>("/me").then((r) => {
      setMember(r.data.member);
      setForm({
        first_name: r.data.member.first_name,
        last_name: r.data.member.last_name,
        phone: r.data.member.phone ?? "",
        email: r.data.member.email ?? "",
      });
    }).catch(() => {});
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSaved(false);
    try {
      const r = await api.put<Member>("/me", {
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone || null,
        email: form.email || null,
      });
      setMember(r.data);
      setSaved(true);
    } catch (err: any) {
      setError(errMsg(err, "Failed to save profile"));
    }
  };

  return (
    <div>
      <div className="page-header"><h2>My Profile</h2></div>

      <div className="card">
        <div className="portal-profile-head">
          <div className="portal-profile-avatar">
            {user?.profile_photo_url ? (
              <img src={user.profile_photo_url} alt="" />
            ) : (
              member?.full_name?.charAt(0)?.toUpperCase() ?? "M"
            )}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{member?.full_name ?? user?.full_name}</div>
            <div style={{ color: "var(--muted)", fontSize: ".85rem" }}>
              {church?.name} · Member · @{user?.username}
            </div>
          </div>
        </div>

        <form onSubmit={submit}>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Full name</label>
            <div style={{ display: "flex", gap: 10 }}>
              <input style={{ flex: 1 }} value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
              <input style={{ flex: 1 }} placeholder="Last name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            </div>
          </div>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          {member && (
            <div style={{ color: "var(--muted)", fontSize: ".85rem", marginBottom: 10 }}>
              Category: <span className="badge blue">{member.category.replace(/_/g, " ")}</span>{" "}
              Status: <span className={`badge ${member.status === "active" ? "green" : "gray"}`}>{member.status}</span>
            </div>
          )}
          {error && <div className="error-text">{error}</div>}
          {saved && <div className="success-text">Profile saved</div>}
          <div className="btn-row">
            <button className="btn btn-primary" type="submit">Save Changes</button>
            <button className="btn btn-danger" type="button" onClick={() => { logout(); navigate("/login"); }}>Log out</button>
          </div>
        </form>
      </div>

      <div style={{ marginTop: 16 }}>
        <Account />
      </div>
    </div>
  );
}
