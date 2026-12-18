import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import api, { assetUrl } from "./api";
import { requestGoogleCode } from "./googleAuth";
import type { Church, User } from "./types";

interface AuthCtx {
  user: User | null;
  church: Church | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  /** Google sign-in. Resolves with signup details when the Google email has no account yet. */
  loginWithGoogle: () => Promise<GoogleSignup | null>;
  loginWithToken: (token: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  refreshChurch: () => Promise<void>;
}

export interface GoogleSignup { email: string; full_name: string; signup_token: string }

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setRawUser] = useState<User | null>(null);
  const setUser = (u: User | null) =>
    setRawUser(u && u.profile_photo_url ? { ...u, profile_photo_url: assetUrl(u.profile_photo_url) } : u);
  const [church, setChurch] = useState<Church | null>(null);
  const [loading, setLoading] = useState(true);

  const loadChurch = async () => {
    try {
      const res = await api.get<Church | null>("/church");
      setChurch(res.data);
    } catch {
      setChurch(null);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get<User>("/auth/me")
      .then(async (res) => {
        setUser(res.data);
        await loadChurch();
      })
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (username: string, password: string) => {
    sessionStorage.removeItem("activeChurchId");
    const res = await api.post("/auth/login/json", { username, password });
    localStorage.setItem("token", res.data.access_token);
    const me = await api.get<User>("/auth/me");
    setUser(me.data);
    await loadChurch();
  };

  const loginWithToken = async (token: string) => {
    sessionStorage.removeItem("activeChurchId");
    localStorage.setItem("token", token);
    const me = await api.get<User>("/auth/me");
    setUser(me.data);
    await loadChurch();
  };

  const loginWithGoogle = async (): Promise<GoogleSignup | null> => {
    const grant = await requestGoogleCode();
    const res = await api.post("/auth/google", grant);
    if (res.data.access_token) {
      await loginWithToken(res.data.access_token);
      return null;
    }
    return { email: res.data.email, full_name: res.data.full_name, signup_token: res.data.signup_token };
  };

  const logout = () => {
    sessionStorage.removeItem("activeChurchId");
    localStorage.removeItem("token");
    setUser(null);
    setChurch(null);
  };

  return (
    <Ctx.Provider value={{ user, church, loading, login, loginWithGoogle, loginWithToken, logout, updateUser: setUser, refreshChurch: loadChurch }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
