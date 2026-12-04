"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight, Lock } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatKES } from "@/lib/constants";
import type { Product } from "@/lib/db/types";

export function CartDrawer({ catalogProducts }: { catalogProducts: Product[] }) {
  const router = useRouter();
  const { user, demoBypassEnabled, openAuthModal, signInDemoPreview } = useAuth();
  const {
    items,
    totalCount,
    subtotalKes,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    changeVariation,
    settings,
  } = useCart();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, closeDrawer]);

  const freeThreshold = Number(settings?.free_delivery_threshold_kes || 0);
  const amountToFree = freeThreshold > 0 ? Math.max(0, freeThreshold - subtotalKes) : 0;

  const handleCheckout = async () => {
    closeDrawer();
    if (!user) {
      if (demoBypassEnabled) {
        const previewUser = await signInDemoPreview("customer");
        if (previewUser) {
          router.push("/checkout");
          return;
        }
      }
      openAuthModal("/checkout");
      return;
    }
    router.push("/checkout");
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-[#102D25]/50 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className="relative z-10 w-full max-w-md bg-[#FAF8F1] text-[#242822] h-full flex flex-col shadow-2xl border-l border-[#C5A46D]/30"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#EDE6D8] bg-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#173F32]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                  Your Cart ({totalCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart drawer"
                className="w-11 h-11 inline-flex items-center justify-center rounded-sm hover:bg-[#EDE6D8] text-[#242822] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {freeThreshold > 0 && items.length > 0 && (
              <div className="px-6 py-3 bg-[#EDE6D8]/70 border-b border-[#C5A46D]/25 text-xs text-[#102D25]">
                {amountToFree === 0 ? (
                  <span className="font-semibold">Complimentary delivery unlocked on your order.</span>
                ) : (
                  <span>
                    Add <strong className="font-semibold">{formatKES(amountToFree)}</strong> more for complimentary delivery.
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-sm bg-[#EDE6D8] flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-[#173F32]" aria-hidden="true" />
                  </div>
                  <p className="font-serif text-2xl font-medium text-[#102D25]">Your cart is empty</p>
                  <p className="mt-2 text-sm text-[#242822]/75 max-w-xs">
                    Explore our Pure Mwea Pishori Rice in sizes from 1 KG pouches to 50 KG sacks.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeDrawer}
                    className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-sm font-medium px-6 py-3 transition-colors"
                  >
                    Shop Pure Mwea Rice
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                items.map((item) => {
                  const productObj = catalogProducts.find((p) => p.id === item.productId);
                  const availableVariations =
                    productObj?.variations.filter((v) => v.isAvailable && v.stockQuantity > 0) ?? [];

                  return (
                    <div
                      key={item.variationId}
                      className="flex gap-4 pb-5 border-b border-[#EDE6D8] last:border-b-0"
                    >
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={closeDrawer}
                        className="w-20 h-24 rounded-sm overflow-hidden bg-[#EDE6D8] shrink-0 border border-[#C5A46D]/20"
                      >
                        <img
                          src={item.imageUrl}
                          alt={`${item.productName} ${item.weightLabel}`}
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${item.productSlug}`}
                              onClick={closeDrawer}
                              className="font-serif text-lg font-semibold text-[#102D25] hover:text-[#173F32] line-clamp-1"
                            >
                              {item.productName}
                            </Link>
                            <p className="text-xs text-[#242822]/65">SKU: {item.sku}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.variationId)}
                            aria-label={`Remove ${item.productName} ${item.weightLabel}`}
                            className="p-1.5 text-[#242822]/50 hover:text-[#9E2A2B] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {availableVariations.length > 1 ? (
                          <div className="mt-2">
                            <label className="sr-only" htmlFor={`drawer-var-${item.variationId}`}>
                              Change pack size
                            </label>
                            <select
                              id={`drawer-var-${item.variationId}`}
                              value={item.variationId}
                              onChange={(e) => {
                                const next = availableVariations.find(
                                  (v) => v.id === Number(e.target.value)
                                );
                                if (next) changeVariation(item.variationId, next);
                              }}
                              className="rounded-xs border border-[#C5A46D]/40 bg-white px-2.5 py-1 text-xs font-medium text-[#102D25]"
                            >
                              {availableVariations.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.weightLabel} — {formatKES(v.priceKes)}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs font-medium text-[#173F32]">{item.weightLabel}</p>
                        )}

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-sm border border-[#173F32]/25 bg-white">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.variationId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 inline-flex items-center justify-center text-[#102D25] hover:bg-[#EDE6D8] rounded-l-sm transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.variationId, item.quantity + 1)}
                              disabled={item.quantity >= item.stockQuantity}
                              aria-label="Increase quantity"
                              className="w-8 h-8 inline-flex items-center justify-center text-[#102D25] hover:bg-[#EDE6D8] rounded-r-sm transition-colors disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-sm font-semibold text-[#102D25] tabular-nums">
                            {formatKES(item.unitPriceKes * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-[#EDE6D8] bg-white space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#242822]/75">Subtotal</span>
                  <span className="font-semibold text-base text-[#102D25] tabular-nums">
                    {formatKES(subtotalKes)}
                  </span>
                </div>
                <p className="text-xs text-[#242822]/65">
                  Delivery fees are calculated at checkout based on your county and preferred dispatch method.
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCheckout()}
                    className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-sm font-semibold tracking-wide px-6 py-3 transition-colors cursor-pointer"
                  >
                    {!user && !demoBypassEnabled && <Lock className="w-4 h-4 text-[#C5A46D]" aria-hidden="true" />}
                    <span>{user || demoBypassEnabled ? "Proceed to Checkout" : "Continue with Google to Checkout"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <Link
                    href="/cart"
                    onClick={closeDrawer}
                    className="w-full min-h-11 inline-flex items-center justify-center rounded-sm border border-[#173F32]/25 hover:bg-[#EDE6D8] text-[#102D25] text-sm font-medium px-6 py-2.5 transition-colors"
                  >
                    View Full Cart
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
