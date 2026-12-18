import { type FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import BrandLogo from "../components/BrandLogo";
import GoogleButton from "../components/GoogleButton";

export default function Login() {
  const { login, loginWithGoogle, user } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate(
      user.role === "member" ? "/portal" : user.role === "system_admin" ? "/console" : "/dashboard",
      { replace: true },
    );
  }, [user, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
      navigate("/dashboard");
    } catch {
      setError("Invalid username or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 400 }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <BrandLogo height={64} className="auth-logo" />
        </div>
        <form onSubmit={submit}>
          <div className="field">
            <label>Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ width: "100%", paddingRight: 64 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  color: "var(--primary)",
                  fontSize: ".8rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: "4px 6px",
                }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          {error && <div className="error-text">{error}</div>}
          <button className="btn btn-primary" disabled={loading} style={{ marginTop: 16 }}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>
        <GoogleButton
          label="Continue with Google"
          onError={setError}
          onClick={async () => {
            const signup = await loginWithGoogle();
            if (signup) navigate("/signup", { state: { google: signup } });
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: ".85rem" }}>
          <Link to="/forgot-password">Forgot your password?</Link>
          <Link to="/signup">Sign up</Link>
        </div>
        <p className="sub" style={{ marginTop: 16, textAlign: "center" }}>
          Need a workspace for your church? <Link to="/setup?mode=register">Register a Church</Link>
        </p>
      </div>
    </div>
  );
}
