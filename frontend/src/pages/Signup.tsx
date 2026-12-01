import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errMsg } from "../api";
import { useAuth } from "../auth";
import logo from "../assets/logo.png";

export default function Signup() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", username: "", password: "", confirm: "", phone: "", email: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/register", {
        full_name: form.full_name,
        username: form.username,
        password: form.password,
        phone: form.phone || null,
        email: form.email || null,
      });
      await login(form.username, form.password);
      navigate("/portal");
    } catch (err: any) {
      setError(errMsg(err, "Sign up failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 480 }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <img src={logo} alt="Churchgate" style={{ width: 120, height: 120, borderRadius: 20 }} />
        </div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field full"><label>Full Name *</label><input value={form.full_name} onChange={set("full_name")} required /></div>
            <div className="field"><label>Username *</label><input value={form.username} onChange={set("username")} required minLength={3} /></div>
            <div className="field"><label>Phone</label><input value={form.phone} onChange={set("phone")} /></div>
            <div className="field"><label>Password * (min 8)</label><input type="password" value={form.password} onChange={set("password")} required minLength={8} /></div>
            <div className="field"><label>Confirm Password *</label><input type="password" value={form.confirm} onChange={set("confirm")} required minLength={8} /></div>
            <div className="field full"><label>Email</label><input type="email" value={form.email} onChange={set("email")} /></div>
          </div>
          {error && <div className="error-text">{error}</div>}
          <button className="btn btn-primary" disabled={loading} style={{ marginTop: 16, width: "100%" }}>
            {loading ? "Creating account…" : "Sign Up"}
          </button>
        </form>
        <p className="sub" style={{ marginTop: 16, textAlign: "center" }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
