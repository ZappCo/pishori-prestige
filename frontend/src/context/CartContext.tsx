"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Product, ProductVariation, StoreSettings } from "@/lib/db/types";
import { useToast } from "./ToastContext";

export interface CartItem {
  productId: number;
  productSlug: string;
  productName: string;
  variationId: number;
  weightLabel: string;
  sku: string;
  unitPriceKes: number;
  quantity: number;
  stockQuantity: number;
  imageUrl: string;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalKes: number;
  drawerOpen: boolean;
  cartBounceKey: number;
  settings: StoreSettings | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, variation: ProductVariation, quantity?: number, openOnAdd?: boolean) => void;
  removeItem: (variationId: number) => void;
  updateQuantity: (variationId: number, quantity: number) => void;
  changeVariation: (oldVariationId: number, newVariation: ProductVariation) => void;
  clearCart: () => void;
  syncCatalogPrices: (products: Product[]) => void;
}

const STORAGE_KEY = "pishori_prestige_cart_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings: StoreSettings | null;
}) {
  const { showToast } = useToast();
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cartBounceKey, setCartBounceKey] = useState(0);
  const settings = initialSettings;

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
      } catch {
        // Ignore corrupt storage
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota issues
    }
  }, [items, hydrated]);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const addItem = useCallback(
    (product: Product, variation: ProductVariation, quantity = 1, openOnAdd = true) => {
      if (!variation.isAvailable || variation.stockQuantity <= 0) {
        showToast(`${product.name} (${variation.weightLabel}) is currently out of stock.`, "error");
        return;
      }

      setItems((prev) => {
        const existing = prev.find((i) => i.variationId === variation.id);
        if (existing) {
          const nextQty = Math.min(variation.stockQuantity, existing.quantity + quantity);
          return prev.map((i) =>
            i.variationId === variation.id
              ? {
                  ...i,
                  quantity: nextQty,
                  unitPriceKes: variation.priceKes,
                  stockQuantity: variation.stockQuantity,
                }
              : i
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            productSlug: product.slug,
            productName: product.name,
            variationId: variation.id,
            weightLabel: variation.weightLabel,
            sku: variation.sku,
            unitPriceKes: variation.priceKes,
            quantity: Math.min(variation.stockQuantity, Math.max(1, quantity)),
            stockQuantity: variation.stockQuantity,
            imageUrl: variation.imageUrl,
          },
        ];
      });

      setCartBounceKey((k) => k + 1);
      showToast(`Added ${quantity} × ${product.name} (${variation.weightLabel}) to your cart.`);
      if (openOnAdd) {
        setDrawerOpen(true);
      }
    },
    [showToast]
  );

  const removeItem = useCallback((variationId: number) => {
    setItems((prev) => prev.filter((i) => i.variationId !== variationId));
  }, []);

  const updateQuantity = useCallback((variationId: number, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.variationId !== variationId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variationId === variationId
          ? { ...i, quantity: Math.min(Math.max(1, i.stockQuantity), quantity) }
          : i
      )
    );
  }, []);

  const changeVariation = useCallback((oldVariationId: number, newVariation: ProductVariation) => {
    setItems((prev) => {
      const target = prev.find((i) => i.variationId === oldVariationId);
      if (!target) return prev;
      const alreadyHasNew = prev.find((i) => i.variationId === newVariation.id);

      if (alreadyHasNew) {
        return prev
          .filter((i) => i.variationId !== oldVariationId)
          .map((i) =>
            i.variationId === newVariation.id
              ? {
                  ...i,
                  quantity: Math.min(newVariation.stockQuantity, i.quantity + target.quantity),
                  unitPriceKes: newVariation.priceKes,
                  stockQuantity: newVariation.stockQuantity,
                }
              : i
          );
      }

      return prev.map((i) =>
        i.variationId === oldVariationId
          ? {
              ...i,
              variationId: newVariation.id,
              weightLabel: newVariation.weightLabel,
              sku: newVariation.sku,
              unitPriceKes: newVariation.priceKes,
              stockQuantity: newVariation.stockQuantity,
              quantity: Math.min(newVariation.stockQuantity, i.quantity),
              imageUrl: newVariation.imageUrl,
            }
          : i
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncCatalogPrices = useCallback((products: Product[]) => {
    const varMap = new Map<number, { product: Product; variation: ProductVariation }>();
    for (const p of products) {
      for (const v of p.variations) {
        varMap.set(v.id, { product: p, variation: v });
      }
    }
    setItems((prev) =>
      prev
        .map((item) => {
          const match = varMap.get(item.variationId);
          if (!match) return item;
          return {
            ...item,
            productName: match.product.name,
            weightLabel: match.variation.weightLabel,
            sku: match.variation.sku,
            unitPriceKes: match.variation.priceKes,
            stockQuantity: match.variation.stockQuantity,
            imageUrl: match.variation.imageUrl,
          };
        })
        .filter((i) => i.stockQuantity > 0)
    );
  }, []);

  const totalCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotalKes = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceKes * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotalKes,
        drawerOpen,
        cartBounceKey,
        settings,
        openDrawer,
        closeDrawer,
        addItem,
        removeItem,
        updateQuantity,
        changeVariation,
        clearCart,
        syncCatalogPrices,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
