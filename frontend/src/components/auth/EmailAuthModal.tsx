"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function EmailAuthModal() {
  const { authModalOpen, closeAuthModal, authenticateWithPassword, authError, authBusy } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (authModalOpen && !dialog.open) dialog.showModal();
    else if (!authModalOpen && dialog.open) dialog.close();
  }, [authModalOpen]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => { if (authModalOpen) closeAuthModal(); };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [authModalOpen, closeAuthModal]);

  return <dialog ref={dialogRef} aria-labelledby="account-auth-title" className="m-auto w-[min(92vw,460px)] rounded-sm bg-[#FAF8F1] text-[#242822] p-0 border border-[#C5A46D]/40 shadow-2xl">
    <form className="relative p-6 sm:p-8 space-y-4" onSubmit={(event) => { event.preventDefault(); void authenticateWithPassword({ mode, name, email, password }); }}>
      <button type="button" onClick={closeAuthModal} aria-label="Close sign in modal" className="absolute top-4 right-4 w-11 h-11 inline-flex items-center justify-center rounded-sm"><X className="w-5 h-5" /></button>
      <BrandLogo variant="dark" />
      <h1 id="account-auth-title" className="font-serif text-3xl font-semibold text-[#102D25]">{mode === "login" ? "Sign in to your account" : "Create your account"}</h1>
      <p className="text-sm text-[#242822]/80">Use your email and password to manage orders and delivery addresses.</p>
      {mode === "register" && <label className="block text-sm">Full name<input className="mt-1 w-full min-h-11 rounded-sm border px-3" required minLength={2} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>}
      <label className="block text-sm">Email<input className="mt-1 w-full min-h-11 rounded-sm border px-3" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="block text-sm">Password<input className="mt-1 w-full min-h-11 rounded-sm border px-3" type="password" required minLength={mode === "register" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {authError && <div role="alert" className="rounded-sm border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-4 py-3 text-sm text-[#7F1D1D]">{authError}</div>}
      <button type="submit" disabled={authBusy} className="w-full min-h-12 rounded-sm bg-[#173F32] text-[#FAF8F1] font-medium px-5 py-3.5 disabled:opacity-60">{authBusy ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : mode === "login" ? "Sign In" : "Create Account"}</button>
      <button type="button" className="w-full text-sm underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "New here? Create an account" : "Already registered? Sign in"}</button>
      <p className="flex items-center gap-2 border-t pt-4 text-xs text-[#242822]/70"><ShieldCheck className="w-4 h-4" />Your password is stored securely.</p>
    </form>
  </dialog>;
}
