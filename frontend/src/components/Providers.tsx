"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import type { Product, StoreSettings, User } from "@/lib/db/types";
import { GoogleAuthModal } from "./auth/GoogleAuthModal";
import { CartDrawer } from "./layout/CartDrawer";

export function Providers({
  children,
  initialUser,
  initialAdminUser = null,
  initialSettings,
  catalogProducts,
}: {
  children: React.ReactNode;
  initialUser: User | null;
  initialAdminUser?: User | null;
  initialSettings: StoreSettings;
  catalogProducts: Product[];
}) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider initialUser={initialUser} initialAdminUser={initialAdminUser}>
          <CartProvider initialSettings={initialSettings}>
            {children}
            <CartDrawer catalogProducts={catalogProducts} />
            <GoogleAuthModal />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
