import { type FormEvent, useEffect, useState } from "react";
import api, { errMsg } from "../api";
import type { Church, ChurchInvitation, User } from "../types";
import { useAuth } from "../auth";

const ROLES = ["church_admin", "pastor", "secretary", "attendance_checker", "ministry_leader"];

export function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState({ username: "", email: "", full_name: "", password: "", role: "attendance_checker" });
  const [error, setError] = useState("");
  const [invitations, setInvitations] = useState<ChurchInvitation[]>([]);
  const [inviteForm, setInviteForm] = useState({ full_name: "", email: "", role: "attendance_checker" });
  const [inviteLink, setInviteLink] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = () => api.get<User[]>("/users").then((r) => setUsers(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);
  const loadInvitations = async () => {
    try {
      const { data } = await api.get<ChurchInvitation[]>("/users/invitations");
      setInvitations(data);
      setInviteError("");
    } catch (err) {
      setInviteError(errMsg(err, "Could not load pending invitations"));
    }
  };
  useEffect(() => { void loadInvitations(); }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/users", form);
      setForm({ username: "", email: "", full_name: "", password: "", role: "attendance_checker" });
      load();
    } catch (err: any) {
      setError(errMsg(err, "Failed to create user"));
    }
  };

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    setInviteError("");
    setInviteMessage("");
    setInviteLink("");
    setCopied(false);
    setInviteLoading(true);
    try {
      const { data } = await api.post<ChurchInvitation & { token: string }>("/users/invitations", inviteForm);
      const url = new URL("/accept-invite", window.location.origin);
      url.searchParams.set("token", data.token);
      setInviteLink(url.toString());
      setInviteMessage("Invite created. Share this one-time link with the person you invited.");
      setInviteForm({ full_name: "", email: "", role: "attendance_checker" });
      await loadInvitations();
    } catch (err) {
      setInviteError(errMsg(err, "Could not create invitation"));
    } finally {
      setInviteLoading(false);
    }
  };

  const revokeInvitation = async (invitationId: number) => {
    setInviteError("");
    try {
      await api.delete(`/users/invitations/${invitationId}`);
      await loadInvitations();
    } catch (err) {
      setInviteError(errMsg(err, "Could not revoke invitation"));
    }
  };

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
    } catch {
      setInviteError("Could not copy the link. Select and copy it manually.");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>User Accounts</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>Manage who can sign in</p>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Users</h3>
          <table>
            <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name}</td><td>{u.username}</td>
                  <td><span className="badge">{u.role.replace(/_/g, " ")}</span></td>
                  <td><span className={`badge ${u.is_active ? "green" : "red"}`}>{u.is_active ? "active" : "disabled"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Add User</h3>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="field"><label>Full Name *</label><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></div>
              <div className="field"><label>Username *</label><input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></div>
              <div className="field"><label>Email *</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
              <div className="field"><label>Password * (min 8)</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} /></div>
              <div className="field">
                <label>Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
                </select>
              </div>
            </div>
            {error && <div className="error-text">{error}</div>}
            <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }}>Create User</button>
          </form>
        </div>
        <div className="card">
          <h3>Invite a User</h3>
          <p className="sub">Create a secure, one-time link. Email delivery is not configured, so share the link directly.</p>
          <form onSubmit={invite}>
            <div className="form-grid">
              <div className="field"><label>Full Name *</label><input value={inviteForm.full_name} onChange={(e) => setInviteForm({ ...inviteForm, full_name: e.target.value })} required /></div>
              <div className="field"><label>Email *</label><input type="email" value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} required /></div>
              <div className="field">
                <label>Role</label>
                <select value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}>
                  {ROLES.map((role) => <option key={role} value={role}>{role.replace(/_/g, " ")}</option>)}
                </select>
              </div>
            </div>
            {inviteError && <div className="error-text">{inviteError}</div>}
            {inviteMessage && <div className="success-text">{inviteMessage}</div>}
            {inviteLink && (
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="invite-link">One-time invitation link · expires in 7 days</label>
                <input id="invite-link" value={inviteLink} readOnly onFocus={(event) => event.currentTarget.select()} />
                <button className="btn btn-ghost" type="button" onClick={copyInviteLink} style={{ marginTop: 8 }}>
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>
            )}
            <button className="btn btn-primary" type="submit" disabled={inviteLoading} style={{ marginTop: 14 }}>
              {inviteLoading ? "Creating…" : "Create invitation"}
            </button>
          </form>
          <h4 style={{ marginTop: 24 }}>Pending invitations</h4>
          {invitations.length === 0 ? (
            <p className="sub">No pending invitations.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead><tr><th>Invitee</th><th>Role</th><th>Expires</th><th>Action</th></tr></thead>
                <tbody>
                  {invitations.map((invitation) => (
                    <tr key={invitation.id}>
                      <td>{invitation.full_name}<div className="sub">{invitation.email}</div></td>
                      <td>{invitation.role.replace(/_/g, " ")}</td>
                      <td>{invitation.expires_at.slice(0, 10)}</td>
                      <td><button className="btn btn-ghost btn-sm" type="button" onClick={() => void revokeInvitation(invitation.id)}>Revoke</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ChurchSettings() {
  const { church, refreshChurch, user } = useAuth();
  const [form, setForm] = useState<Partial<Church>>({});
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);

  useEffect(() => { if (church) setForm(church); }, [church]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(""); setSaved(false);
    try {
      await api.put("/church", { ...form, id: church?.id });
      await refreshChurch();
      setSaved(true);
    } catch (err: any) {
      setError(errMsg(err, "Save failed"));
    }
  };

  const set = (k: keyof Church) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value || null }));

  const generateInviteCode = async () => {
    setInviteError("");
    setInviteCode("");
    setInviteLoading(true);
    try {
      const { data } = await api.post<{ code: string }>("/church/invite-code");
      setInviteCode(data.code);
    } catch (err: any) {
      setInviteError(errMsg(err, "Could not generate invite code"));
    } finally {
      setInviteLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header"><h2>Church Settings</h2></div>
      <div className="card">
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field"><label>Church Name *</label><input value={form.name ?? ""} onChange={set("name")} required /></div>
            <div className="field"><label>Logo URL</label><input value={form.logo_url ?? ""} onChange={set("logo_url")} placeholder="https://…" /></div>
            <div className="field"><label>Denomination</label><input value={form.denomination ?? ""} onChange={set("denomination")} /></div>
            <div className="field"><label>Phone</label><input value={form.phone ?? ""} onChange={set("phone")} /></div>
            <div className="field"><label>Email</label><input type="email" value={form.email ?? ""} onChange={set("email")} /></div>
            <div className="field"><label>Pastor's Name</label><input value={form.pastor_name ?? ""} onChange={set("pastor_name")} /></div>
            <div className="field"><label>Founded Date</label><input type="date" value={form.founded_date ?? ""} onChange={set("founded_date")} /></div>
            <div className="field full"><label>Address</label><input value={form.address ?? ""} onChange={set("address")} /></div>
            <div className="field full"><label>Description</label><textarea rows={3} value={form.description ?? ""} onChange={set("description")} /></div>
            <div className="field full">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={form.is_public ?? true}
                  disabled={user?.role !== "church_admin" && user?.role !== "system_admin"}
                  onChange={(event) => setForm((current) => ({ ...current, is_public: event.target.checked }))}
                />{" "}
                Show my church name in public member search
              </label>
              <div className="sub">Turn this off to hide the church from search; members will need an invite code.</div>
            </div>
          </div>
          {error && <div className="error-text">{error}</div>}
          {saved && <div className="success-text">Church settings saved</div>}
          <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }}>Save Settings</button>
        </form>
        {!form.is_public && (
          <div style={{ marginTop: 24 }}>
            <h3>Private Church Invite Code</h3>
            <p className="sub">Generate a code to share with members. Generating a new code replaces the previous one.</p>
            {inviteCode && <div className="success-text">Invite code: <strong>{inviteCode}</strong> — copy it now; it won’t be shown again.</div>}
            {inviteError && <div className="error-text">{inviteError}</div>}
            <button className="btn btn-ghost" type="button" onClick={generateInviteCode} disabled={inviteLoading}>
              {inviteLoading ? "Generating…" : "Generate / Rotate Invite Code"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
