import { type FormEvent, useRef, useState } from "react";
import api, { errMsg } from "../api";
import { useAuth } from "../auth";
import type { User } from "../types";

export default function Account() {
  const { user, updateUser } = useAuth();
  const photoInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [photoSaved, setPhotoSaved] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);

  const uploadPhoto = async () => {
    if (!photo) return;
    setPhotoError("");
    setPhotoSaved(false);
    setPhotoLoading(true);
    try {
      const body = new FormData();
      body.append("file", photo);
      const response = await api.post<User>("/auth/me/profile-photo", body);
      updateUser(response.data);
      setPhoto(null);
      if (photoInput.current) photoInput.current.value = "";
      setPhotoSaved(true);
    } catch (err: unknown) {
      setPhotoError(errMsg(err, "Failed to upload profile photo"));
    } finally {
      setPhotoLoading(false);
    }
  };

  const removePhoto = async () => {
    setPhotoError("");
    setPhotoSaved(false);
    setPhotoLoading(true);
    try {
      const response = await api.delete<User>("/auth/me/profile-photo");
      updateUser(response.data);
      setPhoto(null);
      if (photoInput.current) photoInput.current.value = "";
      setPhotoSaved(true);
    } catch (err: unknown) {
      setPhotoError(errMsg(err, "Failed to remove profile photo"));
    } finally {
      setPhotoLoading(false);
    }
  };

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
    <div>
      <div className="card" style={{ maxWidth: 460 }}>
        <h3>Profile Picture</h3>
        <div className="account-photo">
          {user?.profile_photo_url ? (
            <img src={user.profile_photo_url} alt={`${user.full_name}'s profile`} />
          ) : (
            <span>{user?.full_name?.charAt(0)?.toUpperCase() ?? "U"}</span>
          )}
          <div>
            <div style={{ fontWeight: 600 }}>{user?.full_name}</div>
            <div className="sub">JPEG, PNG, or WebP · up to 5 MB</div>
          </div>
        </div>
        <div className="field" style={{ marginBottom: 14 }}>
          <label htmlFor="profile-photo">Choose a picture</label>
          <input
            ref={photoInput}
            id="profile-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              setPhoto(event.target.files?.[0] ?? null);
              setPhotoError("");
              setPhotoSaved(false);
            }}
          />
        </div>
        {photo && <div className="sub" style={{ marginBottom: 12 }}>{photo.name}</div>}
        {photoError && <div className="error-text">{photoError}</div>}
        {photoSaved && <div className="success-text">Profile picture updated</div>}
        <div className="btn-row">
          <button className="btn btn-primary" type="button" onClick={uploadPhoto} disabled={!photo || photoLoading}>
            {photoLoading ? "Saving…" : "Upload Picture"}
          </button>
          {user?.profile_photo_url && (
            <button className="btn btn-danger" type="button" onClick={removePhoto} disabled={photoLoading}>
              Remove Picture
            </button>
          )}
        </div>
      </div>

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
    </div>
  );
}
