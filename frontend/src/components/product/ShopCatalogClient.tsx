"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Search, Check, ArrowRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatKES } from "@/lib/constants";
import type { Product } from "@/lib/db/types";

const WEIGHT_FILTERS = ["ALL", "1 KG", "2 KG", "5 KG", "10 KG", "25 KG", "50 KG"] as const;

export function ShopCatalogClient({ products }: { products: Product[] }) {
  const { addItem } = useCart();
  const [weightFilter, setWeightFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [selectedVarByProduct, setSelectedVarByProduct] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    for (const p of products) {
      if (p.variations[0]) initial[p.id] = p.variations[0].id;
    }
    return initial;
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchesWeight =
        weightFilter === "ALL" || p.variations.some((v) => v.weightLabel === weightFilter);
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.variations.some((v) => v.sku.toLowerCase().includes(q) || v.weightLabel.toLowerCase().includes(q));
      return matchesWeight && matchesQuery;
    });
  }, [products, weightFilter, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.24em] text-[#C5A46D] font-bold">
          Single-Origin Harvest Catalogue
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#102D25]">
          Shop Pure Mwea Pishori Rice
        </h1>
        <p className="mt-3 text-base text-[#242822]/80">
          Select your preferred pack size from 1 KG kitchen pouches to 50 KG hospitality sacks.
          Add multiple variations to your cart anytime.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-[#EDE6D8]">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by pack weight">
          {WEIGHT_FILTERS.map((wf) => (
            <button
              key={wf}
              type="button"
              onClick={() => {
                setWeightFilter(wf);
                if (wf !== "ALL") {
                  const updates: Record<number, number> = {};
                  for (const p of products) {
                    const match = p.variations.find((v) => v.weightLabel === wf);
                    if (match) updates[p.id] = match.id;
                  }
                  setSelectedVarByProduct((prev) => ({ ...prev, ...updates }));
                }
              }}
              className={`min-h-10 px-4 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                weightFilter === wf
                  ? "bg-[#173F32] text-[#FAF8F1]"
                  : "bg-white border border-[#C5A46D]/40 text-[#102D25] hover:bg-[#EDE6D8]"
              }`}
            >
              {wf === "ALL" ? "All Sizes" : wf}
            </button>
          ))}
        </div>

        <search className="w-full lg:w-80 relative">
          <label htmlFor="catalog-search" className="visually-hidden">
            Search products
          </label>
          <Search
            className="w-4 h-4 text-[#242822]/50 absolute left-4 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product, weight, or SKU..."
            className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 bg-white pl-10 pr-4 text-sm text-[#242822]"
          />
        </search>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-2xl text-[#102D25]">No matching rice products found.</p>
          <button
            type="button"
            onClick={() => {
              setWeightFilter("ALL");
              setQuery("");
            }}
            className="mt-4 rounded-sm bg-[#173F32] text-[#FAF8F1] px-6 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((product) => {
            const activeVar =
              product.variations.find((v) => v.id === selectedVarByProduct[product.id]) ??
              product.variations[0];

            return (
              <article
                key={product.id}
                className="rounded-md bg-white border border-[#C5A46D]/30 overflow-hidden flex flex-col shadow-xs hover:shadow-md transition-shadow"
              >
                <Link
                  href={`/products/${product.slug}`}
                  className="block aspect-[4/3] bg-[#EDE6D8] overflow-hidden relative group"
                >
                  <img
                    src={activeVar?.imageUrl || product.galleryImages[0]}
                    alt={`${product.name} ${activeVar?.weightLabel || ""}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {activeVar && (
                    <span className="absolute top-3.5 left-3.5 rounded-sm bg-[#102D25]/90 text-[#FAF8F1] px-3 py-1 text-[11px] font-semibold tracking-wider uppercase border border-[#C5A46D]/40">
                      {activeVar.weightLabel}
                    </span>
                  )}
                </Link>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#C5A46D] font-bold">
                      {product.subtitle}
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-semibold text-[#102D25]">
                      <Link href={`/products/${product.slug}`} className="hover:text-[#173F32]">
                        {product.name}
                      </Link>
                    </h2>
                    <p className="mt-2 text-sm text-[#242822]/75 line-clamp-2">
                      {product.description}
                    </p>

                    {/* Variation selector */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {product.variations.map((v) => {
                        const selected = v.id === activeVar?.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              setSelectedVarByProduct((prev) => ({ ...prev, [product.id]: v.id }))
                            }
                            className={`px-3 py-1.5 rounded-xs border text-xs font-semibold transition-colors cursor-pointer ${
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

                  {activeVar && (
                    <div className="pt-4 border-t border-[#EDE6D8] space-y-3">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="font-serif text-2xl font-semibold text-[#102D25] tabular-nums">
                            {formatKES(activeVar.priceKes)}
                          </span>
                          <span className="ml-2 text-[11px] text-[#242822]/60 font-mono">
                            {activeVar.sku}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            activeVar.isAvailable ? "text-[#173F32]" : "text-[#9E2A2B]"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          {activeVar.isAvailable ? "In Stock" : "Out of Stock"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!activeVar.isAvailable}
                          onClick={() => addItem(product, activeVar, 1, true)}
                          className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-wider px-3 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-[#C5A46D]" aria-hidden="true" />
                          <span>Add to Cart</span>
                        </button>
                        <Link
                          href={`/products/${product.slug}`}
                          className="min-h-11 inline-flex items-center justify-center gap-1 rounded-sm border border-[#173F32]/25 hover:bg-[#EDE6D8] text-[#102D25] text-xs font-bold uppercase tracking-wider px-3 py-2.5 transition-colors"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
