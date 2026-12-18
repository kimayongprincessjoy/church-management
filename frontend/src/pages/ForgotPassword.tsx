import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"username" | "otp" | "reset">("username");
  const [username, setUsername] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");

  const submitUsername = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const r = await api.post("/auth/forgot-password", { username });
      setEmail(r.data.email);
      setStep("otp");
      setSuccess(`OTP sent to ${r.data.email}`);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/verify-otp", { username, otp_code: otpCode });
      setStep("reset");
      setSuccess("OTP verified. Enter your new password.");
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/reset-password", {
        username,
        otp_code: otpCode,
        new_password: newPassword,
      });
      setSuccess("Password reset successfully! Redirecting to login...");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link className="auth-back" to="/login">← Back to sign in</Link>
        <h1>Forgot Password</h1>

        {step === "username" && (
          <>
            <p className="sub">Enter your username to receive an OTP via email.</p>
            <form onSubmit={submitUsername}>
              <div className="field">
                <label>Username</label>
                <input value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
              </div>
              {error && <div className="error-text">{error}</div>}
              <button className="btn btn-primary" disabled={loading} style={{ marginTop: 16, width: "100%" }}>
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </form>
          </>
        )}

        {step === "otp" && (
          <>
            <p className="sub">Enter the 6-digit OTP sent to <strong>{email}</strong></p>
            {success && <div className="success-text">{success}</div>}
            <form onSubmit={submitOtp}>
              <div className="field">
                <label>OTP Code</label>
                <input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  required
                  autoFocus
                  style={{ textAlign: "center", fontSize: "1.5rem", letterSpacing: "5px" }}
                />
              </div>
              {error && <div className="error-text">{error}</div>}
              <button className="btn btn-primary" disabled={loading || otpCode.length !== 6} style={{ marginTop: 16, width: "100%" }}>
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </form>
            <p className="sub" style={{ marginTop: 16, textAlign: "center" }}>
              Didn't receive it? <button onClick={() => setStep("username")} style={{ background: "none", border: "none", color: "var(--blue)", cursor: "pointer", textDecoration: "underline" }}>Try again</button>
            </p>
          </>
        )}

        {step === "reset" && (
          <>
            <p className="sub">Enter your new password.</p>
            {success && <div className="success-text">{success}</div>}
            <form onSubmit={submitReset}>
              <div className="field">
                <label>New Password</label>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} autoFocus />
              </div>
              <div className="field" style={{ marginTop: 12 }}>
                <label>Confirm Password</label>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
              </div>
              {error && <div className="error-text">{error}</div>}
              <button className="btn btn-primary" disabled={loading} style={{ marginTop: 16, width: "100%" }}>
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          </>
        )}

        <p className="sub" style={{ marginTop: 20, textAlign: "center" }}>
          Remembered it? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
