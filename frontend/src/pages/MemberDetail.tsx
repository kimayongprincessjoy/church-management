import { type FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import api, { errMsg } from "../api";
import type { Member, User } from "../types";

export default function MemberDetail() {
  const { id } = useParams();
  const [member, setMember] = useState<Member | null>(null);
  const [portalUser, setPortalUser] = useState<User | null>(null);
  const [pform, setPform] = useState({ username: "", password: "" });
  const [pmsg, setPmsg] = useState("");
  const [perr, setPerr] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<Member>(`/members/${id}`).then((r) => setMember(r.data)).catch(() => setError("Member not found"));
    api.get<User[]>("/users").then((r) => {
      setPortalUser(r.data.find((u) => u.member_id === Number(id)) ?? null);
    }).catch(() => {});
  }, [id]);

  const createPortal = async (e: FormEvent) => {
    e.preventDefault();
    setPerr(""); setPmsg("");
    try {
      const r = await api.post<User>("/users", {
        username: pform.username,
        password: pform.password,
        full_name: member?.full_name ?? "",
        role: "member",
        member_id: Number(id),
      });
      setPortalUser(r.data);
      setPmsg(`Portal login created for @${r.data.username}`);
    } catch (err: any) {
      setPerr(errMsg(err, "Failed to create portal account"));
    }
  };

  if (error) return <div className="empty-state">{error}</div>;
  if (!member) return <div className="loading-screen">Loading…</div>;

  const fields: [string, any][] = [
    ["Category", member.category.replace(/_/g, " ")],
    ["Status", member.status],
    ["Gender", member.gender],
    ["Birthday", member.birthday],
    ["Phone", member.phone],
    ["Email", member.email],
    ["Address", member.address],
    ["Emergency Contact", member.emergency_contact],
    ["Date Joined", member.joined_date],
    ["Notes", member.notes],
  ];

  return (
    <div>
      <div className="page-header">
        <h2>{member.full_name}</h2>
        <span className={`badge ${member.status === "active" ? "green" : "gray"}`}>{member.status}</span>
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Profile</h3>
          {member.photo_url && <img src={member.photo_url} alt="" style={{ width: 96, height: 96, borderRadius: 12, objectFit: "cover", marginBottom: 12 }} />}
          <table>
            <tbody>
              {fields.map(([k, v]) => (
                <tr key={k}><td style={{ width: 160, color: "var(--muted)" }}>{k}</td><td>{v ?? "—"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <div className="card qr-box">
            <h3>Member QR Code</h3>
            <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>
              Members present this QR at events for instant check-in.
            </p>
            <QRCodeSVG value={`${window.location.origin}/checkin?token=${member.qr_token}`} size={200} />
            <div style={{ marginTop: 12 }}>
              <a
                className="btn btn-ghost btn-sm"
                href={`${import.meta.env.VITE_API_URL ?? ""}/api/attendance/member-qr/${member.id}.png`}
                target="_blank" rel="noreferrer"
              >
                Download PNG
              </a>
            </div>
          </div>
          <div className="card">
            <h3>Portal Access</h3>
            {portalUser ? (
              <p style={{ color: "var(--muted)", fontSize: ".9rem", margin: 0 }}>
                This member can sign in as <strong>@{portalUser.username}</strong>{" "}
                <span className={`badge ${portalUser.is_active ? "green" : "red"}`}>{portalUser.is_active ? "active" : "disabled"}</span>
              </p>
            ) : (
              <form onSubmit={createPortal}>
                <p style={{ color: "var(--muted)", fontSize: ".85rem", marginTop: 0 }}>
                  Give this member a login for the member portal.
                </p>
                <div className="form-grid">
                  <div className="field"><label>Username *</label><input value={pform.username} onChange={(e) => setPform({ ...pform, username: e.target.value })} required minLength={3} /></div>
                  <div className="field"><label>Password * (min 8)</label><input type="password" value={pform.password} onChange={(e) => setPform({ ...pform, password: e.target.value })} required minLength={8} /></div>
                </div>
                {perr && <div className="error-text">{perr}</div>}
                {pmsg && <div className="success-text">{pmsg}</div>}
                <button className="btn btn-primary btn-sm" type="submit" style={{ marginTop: 10 }}>Create Portal Login</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
