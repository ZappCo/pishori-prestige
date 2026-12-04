"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  isFirebaseAuthConfigured,
  signInWithGooglePopup,
  signOutFirebaseClient,
} from "@/lib/auth/firebase-client";
import type { User } from "@/lib/db/types";

interface AuthContextValue {
  user: User | null;
  adminUser: User | null;
  loading: boolean;
  googleConfigured: boolean;
  devAuthAllowed: boolean;
  demoBypassEnabled: boolean;
  authModalOpen: boolean;
  authRedirectTo: string | null;
  authError: string | null;
  authBusy: boolean;
  openAuthModal: (redirectTo?: string) => void;
  closeAuthModal: () => void;
  continueWithGoogle: () => Promise<void>;
  signInDevSandbox: (role: "customer" | "admin") => Promise<void>;
  signInDemoPreview: (role?: "customer" | "admin") => Promise<User | null>;
  signOut: (scope?: "customer" | "admin") => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialUser,
  initialAdminUser = null,
}: {
  children: React.ReactNode;
  initialUser: User | null;
  initialAdminUser?: User | null;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(initialUser);
  const [adminUser, setAdminUser] = useState<User | null>(
    initialAdminUser ?? (initialUser?.role === "admin" ? initialUser : null)
  );
  const [loading, setLoading] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(() => isFirebaseAuthConfigured());
  const [devAuthAllowed, setDevAuthAllowed] = useState(false);
  const [demoBypassEnabled, setDemoBypassEnabled] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRedirectTo, setAuthRedirectTo] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      setLoading(true);
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        user: User | null;
        adminUser?: User | null;
        googleConfigured: boolean;
        devAuthAllowed: boolean;
        demoBypassEnabled?: boolean;
      };
      setUser(data.user);
      setAdminUser(data.adminUser ?? (data.user?.role === "admin" ? data.user : null));
      setGoogleConfigured(data.googleConfigured);
      setDevAuthAllowed(data.devAuthAllowed);
      setDemoBypassEnabled(Boolean(data.demoBypassEnabled));
      return data.user;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            user: User | null;
            adminUser?: User | null;
            googleConfigured: boolean;
            devAuthAllowed: boolean;
            demoBypassEnabled?: boolean;
          } | null
        ) => {
          if (!active || !data) return;
          setUser(data.user);
          setAdminUser(data.adminUser ?? (data.user?.role === "admin" ? data.user : null));
          setGoogleConfigured(data.googleConfigured);
          setDevAuthAllowed(data.devAuthAllowed);
          setDemoBypassEnabled(Boolean(data.demoBypassEnabled));
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const openAuthModal = useCallback((redirectTo?: string) => {
    setAuthError(null);
    setAuthRedirectTo(redirectTo ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthError(null);
  }, []);

  const completeAuthRedirect = useCallback(
    (target: string | null) => {
      setAuthModalOpen(false);
      setAuthError(null);
      router.refresh();
      if (target) {
        router.push(target);
      }
      setAuthRedirectTo(null);
    },
    [router]
  );

  const continueWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const idToken = await signInWithGooglePopup();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Unable to verify Google account.");
      }
      setUser(data.user);
      completeAuthRedirect(authRedirectTo);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Google sign-in failed";
      if (message === "FIREBASE_NOT_CONFIGURED") {
        setAuthError(
          "Google OAuth keys (NEXT_PUBLIC_FIREBASE_*) are not yet configured in .env.local. Add your Firebase project keys to enable live Google sign-in."
        );
      } else if (message.includes("auth/popup-closed-by-user") || message.includes("auth/cancelled-popup-request")) {
        setAuthError("Sign-in was cancelled. Click Continue with Google whenever you are ready.");
      } else if (message.includes("auth/popup-blocked")) {
        setAuthError("Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.");
      } else {
        setAuthError(message);
      }
    } finally {
      setAuthBusy(false);
    }
  }, [authRedirectTo, completeAuthRedirect]);

  const signInDevSandbox = useCallback(
    async (role: "customer" | "admin") => {
      setAuthError(null);
      setAuthBusy(true);
      try {
        const res = await fetch("/api/auth/dev-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        });
        const data = (await res.json()) as { user?: User; error?: string };
        if (!res.ok || !data.user) {
          throw new Error(data.error || "Development sign-in failed.");
        }
        if (role === "admin") {
          setAdminUser(data.user);
        } else {
          setUser(data.user);
        }
        completeAuthRedirect(authRedirectTo);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : "Unable to start dev session.");
      } finally {
        setAuthBusy(false);
      }
    },
    [authRedirectTo, completeAuthRedirect]
  );

  const signInDemoPreview = useCallback(
    async (role: "customer" | "admin" = "customer"): Promise<User | null> => {
      setAuthError(null);
      setAuthBusy(true);
      try {
        const res = await fetch("/api/auth/demo-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        });
        const data = (await res.json()) as { user?: User; error?: string };
        if (!res.ok || !data.user) {
          throw new Error(data.error || "Preview sign-in failed.");
        }
        if (role === "admin") {
          setAdminUser(data.user);
        } else {
          setUser(data.user);
        }
        router.refresh();
        return data.user;
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : "Unable to start preview session.");
        return null;
      } finally {
        setAuthBusy(false);
      }
    },
    [router]
  );

  const signOut = useCallback(
    async (scope: "customer" | "admin" = "customer") => {
      if (scope === "customer") {
        await signOutFirebaseClient();
      }
      await fetch(`/api/auth/session?scope=${scope}`, { method: "DELETE" });
      if (scope === "admin") {
        setAdminUser(null);
      } else {
        setUser(null);
      }
      router.refresh();
    },
    [router]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        adminUser,
        loading,
        googleConfigured,
        devAuthAllowed,
        demoBypassEnabled,
        authModalOpen,
        authRedirectTo,
        authError,
        authBusy,
        openAuthModal,
        closeAuthModal,
        continueWithGoogle,
        signInDevSandbox,
        signInDemoPreview,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
