"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatKES } from "@/lib/constants";
import type { Product } from "@/lib/db/types";

export default function CartPage() {
  const router = useRouter();
  const { user, demoBypassEnabled, openAuthModal, signInDemoPreview } = useAuth();
  const {
    items,
    totalCount,
    subtotalKes,
    settings,
    updateQuantity,
    removeItem,
    changeVariation,
  } = useCart();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d: { products?: Product[] }) => {
        if (d.products) setProducts(d.products);
      })
      .catch(() => {});
  }, []);

  const freeThreshold = Number(settings?.free_delivery_threshold_kes || 0);
  const nairobiFee = Number(settings?.delivery_nairobi_fee || 250);
  const qualifiesFree = freeThreshold > 0 && subtotalKes >= freeThreshold;
  const estimatedDelivery = items.length === 0 ? 0 : qualifiesFree ? 0 : nairobiFee;

  const handleProceedToCheckout = async () => {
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#EDE6D8]">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] font-bold">
            Review Your Selection
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-[#102D25]">
            Shopping Cart ({totalCount})
          </h1>
        </div>
        <Link
          href="/shop"
          className="text-xs font-bold uppercase tracking-wider text-[#173F32] hover:text-[#102D25] border-b border-[#C5A46D] pb-1"
        >
          Continue Shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="py-20 text-center max-w-md mx-auto">
          <div className="w-20 h-20 rounded-sm bg-[#EDE6D8] flex items-center justify-center mx-auto mb-5">
            <ShoppingBag className="w-8 h-8 text-[#173F32]" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-3xl font-semibold text-[#102D25]">Your cart is empty</h2>
          <p className="mt-2 text-sm text-[#242822]/75">
            Explore Pure Mwea Pishori Rice in sizes ranging from 1 KG kitchen pouches to 50 KG sacks.
          </p>
          <Link
            href="/shop"
            className="mt-7 min-h-12 inline-flex items-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-[0.14em] px-8 py-3.5 transition-colors"
          >
            <span>Shop Pure Mwea Rice</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => {
              const productObj = products.find((p) => p.id === item.productId);
              const availableVars =
                productObj?.variations.filter((v) => v.isAvailable && v.stockQuantity > 0) ?? [];

              return (
                <div
                  key={item.variationId}
                  className="rounded-sm bg-white border border-[#C5A46D]/25 p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
                >
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="w-24 h-28 rounded-sm overflow-hidden bg-[#EDE6D8] shrink-0"
                  >
                    <img
                      src={item.imageUrl}
                      alt={`${item.productName} ${item.weightLabel}`}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="font-serif text-2xl font-semibold text-[#102D25] hover:text-[#173F32]"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-[#242822]/65 font-mono">
                          SKU: {item.sku} · {formatKES(item.unitPriceKes)} each
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.variationId)}
                        aria-label={`Remove ${item.productName} ${item.weightLabel}`}
                        className="p-2 text-[#242822]/50 hover:text-[#9E2A2B] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                      <div className="flex flex-wrap items-center gap-3">
                        {availableVars.length > 1 ? (
                          <div>
                            <label
                              htmlFor={`cart-var-${item.variationId}`}
                              className="text-xs text-[#242822]/70 mr-2"
                            >
                              Pack Size:
                            </label>
                            <select
                              id={`cart-var-${item.variationId}`}
                              value={item.variationId}
                              onChange={(e) => {
                                const next = availableVars.find(
                                  (v) => v.id === Number(e.target.value)
                                );
                                if (next) changeVariation(item.variationId, next);
                              }}
                              className="rounded-xs border border-[#C5A46D]/40 bg-[#FAF8F1] px-3 py-1.5 text-xs font-semibold text-[#102D25]"
                            >
                              {availableVars.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.weightLabel} — {formatKES(v.priceKes)}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <span className="rounded-sm bg-[#EDE6D8] px-3 py-1 text-xs font-semibold text-[#102D25]">
                            {item.weightLabel}
                          </span>
                        )}

                        <div className="inline-flex items-center rounded-sm border border-[#173F32]/25 bg-[#FAF8F1]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.variationId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-9 h-9 inline-flex items-center justify-center rounded-l-sm hover:bg-[#EDE6D8] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-9 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.variationId, item.quantity + 1)}
                            disabled={item.quantity >= item.stockQuantity}
                            aria-label="Increase quantity"
                            className="w-9 h-9 inline-flex items-center justify-center rounded-r-sm hover:bg-[#EDE6D8] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="font-serif text-2xl font-semibold text-[#102D25] tabular-nums">
                        {formatKES(item.unitPriceKes * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-4 rounded-md bg-white border border-[#C5A46D]/30 p-6 sm:p-8 space-y-5 shadow-xs sticky top-24">
            <h2 className="font-serif text-2xl font-semibold text-[#102D25] pb-4 border-b border-[#EDE6D8]">
              Order Summary
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#242822]/75">Subtotal</span>
                <span className="font-semibold text-[#102D25] tabular-nums">
                  {formatKES(subtotalKes)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#242822]/75">Est. Nairobi Delivery</span>
                <span className="font-semibold text-[#102D25] tabular-nums">
                  {qualifiesFree ? "Complimentary" : formatKES(estimatedDelivery)}
                </span>
              </div>
              <p className="text-xs text-[#242822]/60">
                Final delivery fee depends on your county and dispatch method chosen at checkout.
              </p>
            </div>

            <div className="pt-4 border-t border-[#EDE6D8] flex justify-between items-baseline">
              <span className="text-sm font-bold uppercase tracking-wider text-[#102D25]">
                Estimated Total
              </span>
              <span className="font-serif text-3xl font-semibold text-[#102D25] tabular-nums">
                {formatKES(subtotalKes + estimatedDelivery)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleProceedToCheckout()}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs sm:text-sm font-bold uppercase tracking-[0.12em] px-6 py-3.5 transition-colors cursor-pointer"
            >
              {!user && !demoBypassEnabled && <Lock className="w-4 h-4 text-[#C5A46D]" aria-hidden="true" />}
              <span>{user || demoBypassEnabled ? "Proceed to Checkout" : "Continue with Google to Checkout"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {!user && !demoBypassEnabled && (
              <p className="text-xs text-center text-[#242822]/65">
                Google authentication is required before checkout. Your cart stays saved.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
