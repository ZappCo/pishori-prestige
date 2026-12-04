"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { useCart } from "@/context/CartContext";
import { formatKES } from "@/lib/constants";
import type { Product } from "@/lib/db/types";

export function FeaturedProductsSection({ products }: { products: Product[] }) {
  const { addItem } = useCart();
  const [selectedByProduct, setSelectedByProduct] = useState<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    for (const p of products) {
      if (p.variations[0]) map[p.id] = p.variations[0].id;
    }
    return map;
  });

  if (products.length === 0) return null;

  return (
    <section id="featured-products" className="py-20 sm:py-28 bg-[#EDE6D8]/55 border-y border-[#C5A46D]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#173F32] font-bold">
              Our Flagship Harvest
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-5xl font-semibold text-[#102D25]">
              Shop Pure Mwea Pishori Rice
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#173F32] hover:text-[#102D25] border-b border-[#C5A46D] pb-1 w-fit"
          >
            <span>View Full Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product, idx) => {
            const activeVar =
              product.variations.find((v) => v.id === selectedByProduct[product.id]) ??
              product.variations[0];

            return (
              <ScrollReveal key={product.id} delay={idx * 0.08}>
                <article className="bg-white rounded-sm border border-[#C5A46D]/25 overflow-hidden flex flex-col h-full group hover:shadow-md transition-shadow">
                  <Link
                    href={`/products/${product.slug}`}
                    className="block aspect-[4/3] bg-[#EDE6D8] overflow-hidden relative"
                  >
                    <img
                      src={activeVar?.imageUrl || product.galleryImages[0] || "/images/pishori-pouch-pack.jpg"}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {activeVar && (
                      <span className="absolute top-3 left-3 rounded-sm bg-[#102D25]/90 text-[#FAF8F1] px-3 py-1 text-[11px] font-semibold tracking-wider uppercase border border-[#C5A46D]/40">
                        {activeVar.weightLabel}
                      </span>
                    )}
                  </Link>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#C5A46D] font-bold">
                        {product.subtitle}
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-semibold text-[#102D25]">
                        <Link href={`/products/${product.slug}`} className="hover:text-[#173F32]">
                          {product.name}
                        </Link>
                      </h3>
                      <p className="mt-2 text-sm text-[#242822]/75 line-clamp-2">
                        {product.description}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {product.variations.map((v) => {
                          const selected = v.id === activeVar?.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() =>
                                setSelectedByProduct((prev) => ({ ...prev, [product.id]: v.id }))
                              }
                              className={`px-2.5 py-1 rounded-xs border text-xs font-semibold transition-colors cursor-pointer ${
                                selected
                                  ? "bg-[#173F32] text-[#FAF8F1] border-[#173F32]"
                                  : "bg-[#FAF8F1] text-[#102D25] border-[#C5A46D]/35 hover:border-[#173F32]"
                              }`}
                            >
                              {v.weightLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#EDE6D8] space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="font-serif text-2xl font-semibold text-[#102D25] tabular-nums">
                          {activeVar ? formatKES(activeVar.priceKes) : "—"}
                        </span>
                        {activeVar && (
                          <span className="text-[11px] text-[#242822]/60 font-mono">
                            {activeVar.sku}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!activeVar?.isAvailable}
                          onClick={() => activeVar && addItem(product, activeVar, 1, true)}
                          className="min-h-10 inline-flex items-center justify-center gap-1.5 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-wider px-3 py-2 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-[#C5A46D]" aria-hidden="true" />
                          <span>Add to Cart</span>
                        </button>
                        <Link
                          href={`/products/${product.slug}`}
                          className="min-h-10 inline-flex items-center justify-center gap-1 rounded-sm bg-[#FAF8F1] border border-[#173F32]/30 hover:bg-[#EDE6D8] text-[#102D25] text-xs font-bold uppercase tracking-wider px-3 py-2 transition-colors"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
