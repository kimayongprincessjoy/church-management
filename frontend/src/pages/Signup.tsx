import { type FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { errMsg } from "../api";
import { useAuth, type GoogleSignup } from "../auth";
import BrandLogo from "../components/BrandLogo";
import GoogleButton from "../components/GoogleButton";
import type { ChurchOption } from "../types";

export default function Signup() {
  const { login, loginWithGoogle, loginWithToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [google, setGoogle] = useState<GoogleSignup | null>(
    (location.state as { google?: GoogleSignup } | null)?.google ?? null,
  );
  const [form, setForm] = useState({
    full_name: google?.full_name ?? "", username: "", password: "", confirm: "", phone: "", email: "",
  });
  const [churchSearch, setChurchSearch] = useState("");
  const [churches, setChurches] = useState<ChurchOption[]>([]);
  const [selectedChurch, setSelectedChurch] = useState<ChurchOption | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [loadingChurches, setLoadingChurches] = useState(false);
  const [churchLookupError, setChurchLookupError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const query = churchSearch.trim();
    if (selectedChurch || query.length < 2) return;

    let active = true;
    const timeout = window.setTimeout(() => {
      api.get<ChurchOption[]>("/church/options", { params: { q: query } })
        .then(({ data }) => {
          if (active) setChurches(data);
        })
        .catch((err) => {
          if (active) {
            setChurches([]);
            setChurchLookupError(errMsg(err, "Could not search churches"));
          }
        })
        .finally(() => {
          if (active) setLoadingChurches(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [churchSearch, selectedChurch]);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!google && form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    if (!selectedChurch && !inviteCode.trim()) {
      setError("Search for a public church or enter a private church invite code");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/register", {
        full_name: form.full_name,
        username: google ? null : form.username,
        password: google ? null : form.password,
        google_signup_token: google?.signup_token ?? null,
        phone: form.phone || null,
        email: google ? null : form.email || null,
        church_id: selectedChurch?.id ?? null,
        church_invite_code: selectedChurch ? null : inviteCode.trim() || null,
      });
      if (google) await loginWithToken(res.data.access_token);
      else await login(form.username, form.password);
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
        <Link className="auth-back" to="/login">← Back to sign in</Link>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <BrandLogo height={64} className="auth-logo" />
        </div>
        {google && (
          <p className="sub google-signup-note">
            Signing up with Google as <strong>{google.email}</strong>. Choose your church to finish.
          </p>
        )}
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field full"><label>Full Name *</label><input value={form.full_name} onChange={set("full_name")} required /></div>
            <div className="field full">
              <label htmlFor="church-search">Search for your church</label>
              <input
                id="church-search"
                value={churchSearch}
                onChange={(event) => {
                  const value = event.target.value;
                  setChurchSearch(value);
                  setSelectedChurch(null);
                  setInviteCode("");
                  setChurches([]);
                  setLoadingChurches(value.trim().length >= 2);
                  setChurchLookupError("");
                }}
                placeholder="Type at least 2 characters"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={churches.length > 0}
                aria-controls="church-search-results"
              />
              {selectedChurch && <div className="sub">Selected: {selectedChurch.name}</div>}
              {loadingChurches && <div className="sub">Searching public churches…</div>}
              {churchLookupError && <div className="error-text">{churchLookupError}</div>}
              {!loadingChurches && churchSearch.trim().length >= 2 && !selectedChurch && !churchLookupError && churches.length === 0 && (
                <div className="sub">No public churches found. If your church is private, use its invite code below.</div>
              )}
              {churches.length > 0 && (
                <div id="church-search-results" role="listbox" className="church-search-results">
                  {churches.map((church) => (
                    <button
                      key={church.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => {
                        setSelectedChurch(church);
                        setChurchSearch(church.name);
                        setChurches([]);
                        setInviteCode("");
                      }}
                    >
                      {church.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="sub">Only public church names appear in search.</div>
            </div>
            <div className="field full">
              <label htmlFor="church-invite-code">Private church invite code</label>
              <input
                id="church-invite-code"
                value={inviteCode}
                onChange={(event) => {
                  setInviteCode(event.target.value);
                  setSelectedChurch(null);
                  setChurchSearch("");
                  setError("");
                }}
                autoComplete="off"
              />
            </div>
            {!google && <div className="field"><label>Username *</label><input value={form.username} onChange={set("username")} required minLength={3} /></div>}
            <div className="field"><label>Phone</label><input value={form.phone} onChange={set("phone")} /></div>
            {!google && <div className="field"><label>Password * (min 8)</label><input type="password" value={form.password} onChange={set("password")} required minLength={8} /></div>}
            {!google && <div className="field"><label>Confirm Password *</label><input type="password" value={form.confirm} onChange={set("confirm")} required minLength={8} /></div>}
            {!google && <div className="field full"><label>Email</label><input type="email" value={form.email} onChange={set("email")} /></div>}
          </div>
          {error && <div className="error-text">{error}</div>}
          <button className="btn btn-primary" disabled={loading} style={{ marginTop: 16, width: "100%" }}>
            {loading ? "Creating account…" : "Sign Up"}
          </button>
        </form>
        {!google && (
          <GoogleButton
            label="Sign up with Google"
            onError={setError}
            onClick={async () => {
              const signup = await loginWithGoogle();
              if (signup) {
                setGoogle(signup);
                setForm((f) => ({ ...f, full_name: signup.full_name }));
              } else {
                navigate("/");
              }
            }}
          />
        )}
        <p className="sub" style={{ marginTop: 16, textAlign: "center" }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
