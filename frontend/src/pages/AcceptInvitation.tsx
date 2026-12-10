import { type FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errMsg } from "../api";

interface InvitationDetails {
  email: string;
  full_name: string;
  role: string;
  church_name: string;
  expires_at: string;
}

export default function AcceptInvitation() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [details, setDetails] = useState<InvitationDetails | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(Boolean(token));
  const [submitting, setSubmitting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState(token ? "" : "This invitation link is missing its token.");

  useEffect(() => {
    if (!token) return;
    let active = true;
    api.get<InvitationDetails>(`/auth/invitations/${encodeURIComponent(token)}`)
      .then(({ data }) => {
        if (active) setDetails(data);
      })
      .catch((err) => {
        if (active) setError(errMsg(err, "This invitation is invalid or has expired."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/auth/invitations/accept", { token, username, password });
      setAccepted(true);
    } catch (err) {
      setError(errMsg(err, "Could not accept this invitation."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 460 }}>
        <h1>Accept invitation</h1>
        {loading ? (
          <p className="sub">Checking your invitation…</p>
        ) : accepted ? (
          <>
            <p>Your account is ready. Sign in with the username and password you created.</p>
            <Link className="btn btn-primary" to="/login">Go to sign in</Link>
          </>
        ) : details ? (
          <>
            <p>
              You’re invited to join <strong>{details.church_name}</strong> as{" "}
              <strong>{details.role.replace(/_/g, " ")}</strong>.
            </p>
            <p className="sub">Invitation for {details.full_name} ({details.email})</p>
            <form onSubmit={submit}>
              <div className="field">
                <label htmlFor="invite-username">Username *</label>
                <input id="invite-username" value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} required />
              </div>
              <div className="field">
                <label htmlFor="invite-password">Create password *</label>
                <input id="invite-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
              </div>
              <div className="field">
                <label htmlFor="invite-confirm-password">Confirm password *</label>
                <input id="invite-confirm-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} required />
              </div>
              {error && <div className="error-text" role="alert">{error}</div>}
              <button className="btn btn-primary" type="submit" disabled={submitting}>
                {submitting ? "Accepting…" : "Create account"}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="error-text" role="alert">{error}</p>
            <Link to="/login">Return to sign in</Link>
          </>
        )}
      </div>
    </div>
  );
}
