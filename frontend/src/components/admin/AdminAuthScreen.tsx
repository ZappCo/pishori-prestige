"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  PackageCheck,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

type AuthMode = "login" | "register";

export function AdminAuthScreen({ initialMode = "login" }: { initialMode?: AuthMode }) {
  const router = useRouter();
  const { user, adminUser, continueWithGoogle, signInDemoPreview, demoBypassEnabled, refreshUser, authBusy } =
    useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (adminUser?.role === "admin") {
      router.replace("/admin");
    }
  }, [adminUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "login" ? "/api/admin/auth/login" : "/api/admin/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, inviteCode };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      await refreshUser();
      showToast(
        mode === "login"
          ? "Signed in to Pishori Prestige Admin."
          : "Administrator account created."
      );
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while contacting authentication server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white text-[#242822]">
      {/* LEFT PANEL: Clean White Auth Form */}
      <div className="flex flex-col justify-between px-6 sm:px-14 lg:px-20 py-8 sm:py-10 bg-white">
        <div className="flex items-center justify-between gap-4">
          <div className="cursor-default select-none">
            <BrandLogo variant="dark" />
          </div>
          <span className="rounded-sm bg-[#FAF8F1] border border-[#C5A46D]/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#173F32]">
            Admin Portal
          </span>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-10">
          <h1 className="font-sans text-3xl font-bold tracking-tight text-[#102D25]">
            {mode === "login" ? "Welcome Back!" : "Register Admin"}
          </h1>
          <p className="mt-2 text-sm text-[#242822]/70 leading-relaxed">
            {mode === "login"
              ? "Sign in to access your dashboard and manage Pishori Prestige inventory and pilot orders."
              : "Create an administrator account to manage Pure Mwea Pishori packs, orders, and settings."}
          </p>

          {user && user.role !== "admin" && !adminUser && (
            <div className="mt-4 rounded-sm border border-[#C5A46D]/50 bg-[#FAF8F1] px-4 py-3 text-xs text-[#102D25]">
              Currently signed in as customer <strong>{user.email}</strong>. Sign in or register an
              administrator account below to access the dashboard.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-sm border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-4 py-3 text-sm text-[#7F1D1D]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label htmlFor="admin-name" className="block text-xs font-semibold text-[#102D25] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-[#242822]/45 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full min-h-12 rounded-sm border border-[#D8D5CC] bg-white pl-10 pr-4 text-sm text-[#102D25] focus:border-[#173F32]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#102D25] mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#242822]/45 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  required
                  autoComplete={mode === "login" ? "username" : "email"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full min-h-12 rounded-sm border border-[#D8D5CC] bg-white pl-10 pr-4 text-sm text-[#102D25] focus:border-[#173F32]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#102D25] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#242822]/45 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "register" ? 8 : 1}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "register" ? "Minimum 8 characters" : "Enter your password"}
                  className="w-full min-h-12 rounded-sm border border-[#D8D5CC] bg-white pl-10 pr-12 text-sm text-[#102D25] focus:border-[#173F32]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-xs text-[#242822]/55 hover:text-[#102D25] hover:bg-[#FAF8F1] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label htmlFor="admin-invite" className="block text-xs font-semibold text-[#102D25] mb-1.5">
                  Admin Invite Key (If Configured)
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-4 h-4 text-[#242822]/45 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-invite"
                    name="inviteCode"
                    type="password"
                    autoComplete="off"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Optional for first local admin setup"
                    className="w-full min-h-12 rounded-sm border border-[#D8D5CC] bg-white pl-10 pr-4 text-sm text-[#102D25] focus:border-[#173F32]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-12 rounded-sm bg-[#102D25] hover:bg-[#173F32] text-[#FAF8F1] text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin text-[#C5A46D]" />}
              <span>{mode === "login" ? "Sign In" : "Create Admin Account"}</span>
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3 text-xs text-[#242822]/45 uppercase tracking-wider font-semibold">
            <span className="flex-1 h-[1px] bg-[#EAE6DC]" />
            <span>OR</span>
            <span className="flex-1 h-[1px] bg-[#EAE6DC]" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void continueWithGoogle()}
              className="w-full min-h-12 rounded-sm border border-[#D8D5CC] bg-white hover:bg-[#FAF8F1] text-sm font-semibold text-[#102D25] flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 10.6 0 12.3s.6 3.3 1.6 5l3.7-2.5z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.9 7.4 23.5 12 23.5z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {demoBypassEnabled && (
              <button
                type="button"
                onClick={async () => {
                  const u = await signInDemoPreview("admin");
                  if (u) {
                    router.push("/admin");
                    router.refresh();
                  }
                }}
                className="w-full min-h-11 rounded-sm border border-[#C5A46D]/60 bg-[#FAF8F1] hover:bg-[#EDE6D8] text-xs font-bold uppercase tracking-wider text-[#102D25] transition-colors cursor-pointer"
              >
                Enter Admin Preview (Quick Demo)
              </button>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-[#242822]/70">
            {mode === "login" ? (
              <>
                Don&apos;t have an Admin Account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode("register");
                  }}
                  className="font-semibold text-[#173F32] hover:underline cursor-pointer"
                >
                  Register Admin
                </button>
              </>
            ) : (
              <>
                Already have an Admin Account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode("login");
                  }}
                  className="font-semibold text-[#173F32] hover:underline cursor-pointer"
                >
                  Sign In
                </button>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center justify-between text-xs text-[#242822]/55">
          <span>Pishori Prestige Store Administration</span>
          <Link href="/" className="hover:text-[#102D25] underline">
            Back to Storefront
          </Link>
        </div>
      </div>

      {/* RIGHT PANEL: Deep Green Editorial Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-[#102D25] text-[#FAF8F1] p-14 xl:p-20 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_75%_20%,rgba(43,115,92,0.48),transparent_56%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 my-auto max-w-lg space-y-7">
          <h2 className="font-serif text-5xl xl:text-6xl font-semibold leading-[1.08] tracking-tight text-[#FAF8F1]">
            Pure by Nature. Prestige in Every Grain.
          </h2>

          <div className="space-y-4">
            <span className="block font-serif text-4xl text-[#C5A46D] leading-none" aria-hidden="true">
              &ldquo;
            </span>
            <p className="text-lg text-[#FAF8F1]/85 leading-relaxed">
              Manage unblended Mwea Pishori pack variations from 1 KG pouches to 50 KG hospitality
              sacks, coordinate pilot orders across Kenya, and monitor stock health from a single
              command center.
            </p>
          </div>

          <div className="flex items-center gap-3.5 pt-2">
            <div className="w-11 h-11 rounded-sm bg-[#173F32] border border-[#C5A46D]/60 flex items-center justify-center text-[#C5A46D]">
              <PackageCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#FAF8F1]">Pishori Prestige Operations</p>
              <p className="text-xs text-[#FAF8F1]/65">Single-Origin Mwea Pishori Commerce</p>
            </div>
          </div>
        </div>

        {/* Bottom Capability Grid (authentic store capabilities matching reference layout) */}
        <div className="relative z-10 pt-8 border-t border-[#FAF8F1]/12 space-y-4">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C5A46D] font-bold">
            Integrated Store Controls
          </p>
          <div className="grid grid-cols-3 gap-y-3 gap-x-6 text-xs font-semibold text-[#FAF8F1]/75">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C5A46D]" aria-hidden="true" />
              Role-Based Access
            </span>
            <span>1 KG – 50 KG SKUs</span>
            <span>Pilot Order Tracking</span>
            <span>Dynamic Pricing</span>
            <span>Stock Level Alerts</span>
            <span>Storefront CMS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
