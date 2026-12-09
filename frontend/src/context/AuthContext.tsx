"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/lib/db/types";

interface AuthContextValue {
  user: User | null;
  adminUser: User | null;
  loading: boolean;
  authModalOpen: boolean;
  authRedirectTo: string | null;
  authError: string | null;
  authBusy: boolean;
  openAuthModal: (redirectTo?: string) => void;
  closeAuthModal: () => void;
  authenticateWithPassword: (input: { mode: "login" | "register"; name?: string; email: string; password: string }) => Promise<void>;
  signOut: (scope?: "customer" | "admin") => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children, initialUser, initialAdminUser = null }: { children: React.ReactNode; initialUser: User | null; initialAdminUser?: User | null }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(initialUser);
  const [adminUser, setAdminUser] = useState<User | null>(initialAdminUser ?? (initialUser?.role === "admin" ? initialUser : null));
  const [loading, setLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRedirectTo, setAuthRedirectTo] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      setLoading(true);
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as { user: User | null; adminUser?: User | null };
      setUser(data.user);
      setAdminUser(data.adminUser ?? (data.user?.role === "admin" ? data.user : null));
      return data.user;
    } catch { return null; } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refreshUser(); }, [refreshUser]);
  const openAuthModal = useCallback((redirectTo?: string) => { setAuthError(null); setAuthRedirectTo(redirectTo ?? null); setAuthModalOpen(true); }, []);
  const closeAuthModal = useCallback(() => { setAuthModalOpen(false); setAuthError(null); }, []);

  const authenticateWithPassword = useCallback(async (input: { mode: "login" | "register"; name?: string; email: string; password: string }) => {
    setAuthError(null); setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) throw new Error(data.error || "Unable to sign in.");
      setUser(data.user);
      setAdminUser(data.user.role === "admin" ? data.user : null);
      setAuthModalOpen(false); setAuthError(null); router.refresh();
      if (authRedirectTo) router.push(authRedirectTo);
      setAuthRedirectTo(null);
    } catch (error) { setAuthError(error instanceof Error ? error.message : "Unable to sign in."); }
    finally { setAuthBusy(false); }
  }, [authRedirectTo, router]);

  const signOut = useCallback(async (scope: "customer" | "admin" = "customer") => {
    await fetch(`/api/auth/session?scope=${scope}`, { method: "DELETE" });
    if (scope === "admin") setAdminUser(null); else setUser(null);
    router.refresh();
  }, [router]);

  return <AuthContext.Provider value={{ user, adminUser, loading, authModalOpen, authRedirectTo, authError, authBusy, openAuthModal, closeAuthModal, authenticateWithPassword, signOut, refreshUser }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
