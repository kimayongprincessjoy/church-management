import { type FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { errMsg } from "../api";

export default function ChurchSetup() {
  const navigate = useNavigate();
  const location = useLocation();
  const isRegistration = new URLSearchParams(location.search).get("mode") === "register";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [form, setForm] = useState({
    name: "", logo_url: "", address: "", denomination: "", phone: "", email: "",
    pastor_name: "", description: "", founded_date: "",
    admin_username: "", admin_email: "", admin_password: "", admin_full_name: "",
    is_public: true,
  });

  const set = (k: string) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const OPTIONAL = ["logo_url", "address", "denomination", "phone", "email", "pastor_name", "description", "founded_date"];
    const payload: any = { ...form };
    for (const k of OPTIONAL) if (payload[k] === "") payload[k] = null;
    try {
      if (isRegistration) {
        await api.post("/church/register", payload);
        setRegistered(true);
      } else {
        await api.post("/church/setup", payload);
        navigate("/login");
      }
    } catch (err: any) {
      setError(errMsg(err, isRegistration ? "Church registration failed" : "Setup failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 640 }}>
        {registered ? (
          <>
            <h1>Church registered</h1>
            <p className="sub">Your church and Church Admin account are ready. Sign in with the account you just created.</p>
            {!form.is_public && (
              <p className="sub">Your church is private. The Church Admin can generate an invite code from Church Settings.</p>
            )}
            <Link className="btn btn-primary" to="/login" style={{ display: "block", textAlign: "center", marginTop: 16 }}>
              Go to Sign In
            </Link>
          </>
        ) : (
          <>
            {isRegistration && <Link className="auth-back" to="/login">← Back to sign in</Link>}
            <h1>{isRegistration ? "Register a Church" : "Church Setup"}</h1>
            <p className="sub">Tell us about your church and create its church administrator account.</p>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="field"><label>Church Name *</label><input value={form.name} onChange={set("name")} required /></div>
                <div className="field"><label>Logo URL</label><input value={form.logo_url} onChange={set("logo_url")} placeholder="https://…" /></div>
                <div className="field"><label>Denomination</label><input value={form.denomination} onChange={set("denomination")} /></div>
                <div className="field"><label>Phone</label><input value={form.phone} onChange={set("phone")} /></div>
                <div className="field"><label>Email</label><input type="email" value={form.email} onChange={set("email")} /></div>
                <div className="field"><label>Pastor's Name</label><input value={form.pastor_name} onChange={set("pastor_name")} /></div>
                <div className="field"><label>Founded Date</label><input type="date" value={form.founded_date} onChange={set("founded_date")} /></div>
                <div className="field full"><label>Address</label><input value={form.address} onChange={set("address")} /></div>
                <div className="field full"><label>Description</label><textarea rows={3} value={form.description} onChange={set("description")} /></div>
                {isRegistration && (
                  <div className="field full">
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={form.is_public}
                        onChange={(event) => setForm((current) => ({ ...current, is_public: event.target.checked }))}
                      />{" "}
                      Show my church name in public member search
                    </label>
                    <div className="sub">Private churches are hidden from search and can be joined with an invite code.</div>
                  </div>
                )}
              </div>

              <h3 style={{ color: "var(--navy)", marginTop: 24 }}>Church Administrator Account</h3>
              <div className="form-grid">
                <div className="field"><label>Full Name *</label><input value={form.admin_full_name} onChange={set("admin_full_name")} required /></div>
                <div className="field"><label>Username *</label><input value={form.admin_username} onChange={set("admin_username")} required /></div>
                <div className="field"><label>Email *</label><input type="email" value={form.admin_email} onChange={set("admin_email")} required /></div>
                <div className="field"><label>Password * (min 8 chars)</label><input type="password" value={form.admin_password} onChange={set("admin_password")} required minLength={8} /></div>
              </div>

              {error && <div className="error-text">{error}</div>}
              <button className="btn btn-primary" disabled={loading} style={{ marginTop: 16, width: "100%" }}>
                {loading ? (isRegistration ? "Registering…" : "Setting up…") : (isRegistration ? "Register Church" : "Complete Setup")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
