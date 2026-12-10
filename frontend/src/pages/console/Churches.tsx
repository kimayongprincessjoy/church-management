import { type FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errMsg } from "../../api";
import { useAuth } from "../../auth";
import type { SystemChurchSummary } from "../../types";

const EMPTY_FORM = {
  name: "",
  address: "",
  phone: "",
  email: "",
  admin_full_name: "",
  admin_username: "",
  admin_email: "",
  admin_password: "",
  is_public: true,
};

export default function ConsoleChurches() {
  const navigate = useNavigate();
  const { refreshChurch } = useAuth();
  const [churches, setChurches] = useState<SystemChurchSummary[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const loadChurches = async () => {
    const { data } = await api.get<SystemChurchSummary[]>("/system/churches");
    setChurches(data);
  };

  useEffect(() => {
    loadChurches().catch(() => setError("Could not load the church directory."));
  }, []);

  const activateChurch = async (churchId: number, path: string) => {
    setError("");
    sessionStorage.setItem("activeChurchId", String(churchId));
    await refreshChurch();
    navigate(path);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await api.post("/system/churches", {
        ...form,
        address: form.address || null,
        phone: form.phone || null,
        email: form.email || null,
      });
      setForm(EMPTY_FORM);
      setSuccess("Church and church administrator created.");
      await loadChurches();
    } catch (err) {
      setError(errMsg(err, "Could not create church."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Churches</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
            Each church has its own administrators and isolated records.
          </p>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Church Directory</h3>
          {churches.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>No churches have been added yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr><th>Church</th><th>Directory</th><th>Users</th><th>Members</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {churches.map((church) => (
                    <tr key={church.id}>
                      <td>
                        <strong>{church.name}</strong>
                        {church.address && <div style={{ color: "var(--muted)", fontSize: ".8rem" }}>{church.address}</div>}
                      </td>
                      <td>{church.is_public ? "Public" : "Private"}</td>
                      <td>{church.user_count}</td>
                      <td>{church.member_count}</td>
                      <td>
                        <div className="btn-row" style={{ margin: 0 }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => activateChurch(church.id, "/")}
                          >
                            Manage
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => activateChurch(church.id, "/church")}
                          >
                            Edit profile
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <h3>Add a Church</h3>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="field full">
                <label>Church Name *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="field full">
                <label>Address</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="field">
                <label>Phone</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="field">
                <label>Church Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="field full">
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={form.is_public}
                    onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                  />
                  Show in public member search
                </label>
              </div>
            </div>
            <h4 style={{ margin: "20px 0 12px" }}>First Church Admin</h4>
            <div className="form-grid">
              <div className="field">
                <label>Full Name *</label>
                <input value={form.admin_full_name} onChange={(e) => setForm({ ...form, admin_full_name: e.target.value })} required />
              </div>
              <div className="field">
                <label>Username *</label>
                <input value={form.admin_username} onChange={(e) => setForm({ ...form, admin_username: e.target.value })} required minLength={3} />
              </div>
              <div className="field">
                <label>Email *</label>
                <input type="email" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} required />
              </div>
              <div className="field">
                <label>Password * (min 8)</label>
                <input type="password" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} required minLength={8} />
              </div>
            </div>
            {error && <div className="error-text">{error}</div>}
            {success && <div className="success-text">{success}</div>}
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 14 }}>
              {loading ? "Creating…" : "Create Church"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
