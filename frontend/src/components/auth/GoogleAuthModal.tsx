"use client";

import React, { useEffect, useRef } from "react";
import { Loader2, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function GoogleAuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    continueWithGoogle,
    signInDevSandbox,
    authError,
    authBusy,
    googleConfigured,
    devAuthAllowed,
  } = useAuth();

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (authModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!authModalOpen && dialog.open) {
      dialog.close();
    }
  }, [authModalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      if (authModalOpen) closeAuthModal();
    };
    dialog.addEventListener("close", handleClose);

    // Light-dismiss fallback for browsers lacking <dialog closedby="any">
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
    };
  }, [authModalOpen, closeAuthModal]);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="google-auth-modal-title"
      className="m-auto w-[min(92vw,460px)] rounded-sm bg-[#FAF8F1] text-[#242822] p-0 border border-[#C5A46D]/40 shadow-2xl"
    >
      <div className="relative p-6 sm:p-8">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in modal"
          className="absolute top-4 right-4 w-11 h-11 inline-flex items-center justify-center rounded-sm text-[#242822]/70 hover:text-[#102D25] hover:bg-[#EDE6D8] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <BrandLogo variant="dark" />
        </div>

        <h1
          id="google-auth-modal-title"
          className="font-serif text-3xl font-semibold text-[#102D25] leading-tight"
        >
          Sign in with Google to continue
        </h1>
        <p className="mt-2.5 text-sm text-[#242822]/80 leading-relaxed">
          To protect your order, save delivery addresses, and enable real-time order tracking,
          every checkout requires a verified Google account. Your shopping cart is safely preserved.
        </p>

        {authError && (
          <div
            role="alert"
            className="mt-4 rounded-sm border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-4 py-3 text-sm text-[#7F1D1D]"
          >
            {authError}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            autoFocus
            disabled={authBusy}
            onClick={() => void continueWithGoogle()}
            className="w-full min-h-12 flex items-center justify-center gap-3 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] font-medium px-5 py-3.5 transition-all shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {authBusy ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#C5A46D]" />
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
            )}
            <span>{authBusy ? "Connecting to Google..." : "Continue with Google"}</span>
          </button>

          {!googleConfigured && devAuthAllowed && (
            <div className="pt-3 border-t border-[#C5A46D]/25">
              <p className="text-xs text-[#242822]/70 mb-2">
                Local Development Sandbox (Firebase OAuth keys not set in <code>.env.local</code>):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signInDevSandbox("customer")}
                  className="min-h-11 rounded-xs border border-[#173F32]/30 bg-white hover:bg-[#EDE6D8] text-xs font-medium text-[#102D25] px-3 py-2 transition-colors cursor-pointer"
                >
                  Dev Customer Sign-In
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signInDevSandbox("admin")}
                  className="min-h-11 rounded-xs border border-[#C5A46D]/60 bg-[#EDE6D8]/60 hover:bg-[#EDE6D8] text-xs font-medium text-[#102D25] px-3 py-2 transition-colors cursor-pointer"
                >
                  Dev Admin Sign-In
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-[#EDE6D8] flex items-center gap-2.5 text-xs text-[#242822]/70">
          <ShieldCheck className="w-4 h-4 text-[#173F32] shrink-0" aria-hidden="true" />
          <span>Guest checkout is disabled to guarantee verified order security and delivery tracking.</span>
        </div>
      </div>
    </dialog>
  );
}
