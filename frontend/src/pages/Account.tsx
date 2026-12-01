import { type FormEvent, useState } from "react";
import api, { errMsg } from "../api";

export default function Account() {
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSaved(false);
    if (form.new_password !== form.confirm) {
      setError("New passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/change-password", {
        current_password: form.current_password,
        new_password: form.new_password,
      });
      setSaved(true);
      setForm({ current_password: "", new_password: "", confirm: "" });
    } catch (err: any) {
      setError(errMsg(err, "Failed to change password"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 460 }}>
      <h3>Change Password</h3>
      <form onSubmit={submit}>
        <div className="field" style={{ marginBottom: 14 }}>
          <label>Current Password</label>
          <input type="password" value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} required />
        </div>
        <div className="field" style={{ marginBottom: 14 }}>
          <label>New Password (min 8)</label>
          <input type="password" value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} required minLength={8} />
        </div>
        <div className="field" style={{ marginBottom: 14 }}>
          <label>Confirm New Password</label>
          <input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required minLength={8} />
        </div>
        {error && <div className="error-text">{error}</div>}
        {saved && <div className="success-text">Password updated</div>}
        <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
          {loading ? "Updating…" : "Update Password"}
        </button>
      </form>
    </div>
  );
}
