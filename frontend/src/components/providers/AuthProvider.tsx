"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { clearAdmin } from "@/lib/admin-store";
import { SESSION_EXPIRED, Unreachable, callApi } from "@/lib/api";
import { forgetDrafts } from "@/lib/draft";

// Google's code is only downloaded once someone asks to sign in.
const SignInDialog = dynamic(() => import("@/components/site/SignInDialog"), { ssr: false });

export interface SessionUser {
  email: string;
  name: string;
  picture: string;
  role: "member" | "admin" | "super_admin";
  loginAt: string;
}

interface AuthContextType {
  user: SessionUser | null;
  loading: boolean;
  /** Resolves to the signed-in person, or to a message saying what went wrong. */
  login: (idToken: string) => Promise<SessionUser | string>;
  logout: () => Promise<void>;
  /** Opens the sign-in window. `then` runs once the person has signed in. */
  openSignIn: (then?: (user: SessionUser) => void) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN = "token";
/** Last known profile, so a returning visitor isn't shown as signed out while the server answers. */
const PROFILE = "csclub.profile";

function readSaved(): { token: string | null; profile: SessionUser | null; storage: boolean } {
  try {
    const token = localStorage.getItem(TOKEN);
    return { token, profile: token ? JSON.parse(localStorage.getItem(PROFILE) ?? "null") : null, storage: true };
  } catch {
    return { token: null, profile: null, storage: false };
  }
}

function save(user: SessionUser | null, token?: string) {
  try {
    if (token) localStorage.setItem(TOKEN, token);
    if (user) localStorage.setItem(PROFILE, JSON.stringify(user));
    else {
      localStorage.removeItem(TOKEN);
      localStorage.removeItem(PROFILE);
    }
  } catch {
    // Browser storage is off; the sign-in cookie still works.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [signIn, setSignIn] = useState<{ then?: (user: SessionUser) => void } | null>(null);

  useEffect(() => {
    async function checkSession() {
      const saved = readSaved();
      if (saved.profile) {
        setUser(saved.profile);
        setLoading(false);
      }
      try {
        // Without a saved token nobody is signed in, so there is nothing to ask the server.
        if (saved.storage && !saved.token) return;
        const reply = await callApi<SessionUser>("/auth/me");
        if (reply.ok && reply.data) {
          setUser(reply.data);
          save(reply.data);
        } else if (reply.status === 401) {
          setUser(null);
          save(null);
        }
      } catch (error) {
        // Offline or slow: keep the saved profile. The server still checks every request.
        if (!(error instanceof Unreachable)) throw error;
      } finally {
        setLoading(false);
      }
    }

    const expire = () => {
      setUser(null);
      save(null);
      clearAdmin();
    };
    window.addEventListener(SESSION_EXPIRED, expire);
    void checkSession();
    return () => window.removeEventListener(SESSION_EXPIRED, expire);
  }, []);

  const login = useCallback(async (idToken: string): Promise<SessionUser | string> => {
    try {
      const reply = await callApi<{ user: SessionUser; token: string }>("/auth/google", {
        method: "POST",
        body: { idToken },
      });
      if (!reply.ok || !reply.data) {
        return reply.message || "Google sign-in didn't work. Try again.";
      }
      save(reply.data.user, reply.data.token);
      setUser(reply.data.user);
      return reply.data.user;
    } catch {
      return "We couldn't reach the server. Check your connection and try again.";
    }
  }, []);

  const logout = useCallback(async () => {
    const request = callApi("/auth/logout", { method: "POST" }).catch(() => undefined);
    save(null);
    // College computers are shared, so nothing typed into a form should outlive the session.
    forgetDrafts();
    clearAdmin();
    setUser(null);
    await request;
  }, []);

  const openSignIn = useCallback((then?: (user: SessionUser) => void) => setSignIn({ then }), []);

  const value = useMemo(
    () => ({ user, loading, login, logout, openSignIn }),
    [user, loading, login, logout, openSignIn],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {signIn && (
        <SignInDialog
          onClose={() => setSignIn(null)}
          onSignedIn={(person) => {
            setSignIn(null);
            signIn.then?.(person);
          }}
        />
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
