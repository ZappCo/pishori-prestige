"use client";

import React from "react";
import Link from "next/link";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { BRAND_ASSETS } from "@/lib/image-registry";

export function BrandIntroSection() {
  return (
    <section className="py-20 sm:py-28 bg-[#FAF8F1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <ScrollReveal className="lg:col-span-5">
            <div className="relative rounded-sm overflow-hidden bg-[#EDE6D8] border border-[#C5A46D]/30 aspect-[4/5] group">
              <img
                src={BRAND_ASSETS.catalogUncookedBowl.src}
                alt={BRAND_ASSETS.catalogUncookedBowl.alt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="lg:col-span-7 space-y-6">
            <p className="text-xs uppercase tracking-[0.24em] text-[#C5A46D] font-bold">
              Crafted for the Discerning Table
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#102D25] leading-[1.12] text-balance">
              Unblended Mwea Pishori Rice, Selected for Unmistakable Fragrance.
            </h2>
            <div className="w-16 h-[1.5px] bg-[#C5A46D]" aria-hidden="true" />
            <p className="text-base text-[#242822]/85 leading-relaxed max-w-2xl text-pretty">
              At Pishori Prestige, we believe the centerpiece of every memorable meal begins long
              before the pot reaches the stove. True Mwea Pishori is cherished across Kenya for its
              natural floral aroma, slender pearlescent grains, and light, non-sticky texture.
            </p>
            <p className="text-base text-[#242822]/80 leading-relaxed max-w-2xl text-pretty">
              Every pouch and sack is packed from single-variety Mwea rice—never diluted with
              non-aromatic grains—so you experience consistent fragrance and clean elongation from
              1 KG tasting pouches to 50 KG family and hospitality sacks.
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                href="/shop"
                className="min-h-11 inline-flex items-center justify-center rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-[0.14em] px-7 py-3 transition-colors"
              >
                Explore All Pack Sizes
              </Link>
              <Link
                href="#why-pishori"
                className="min-h-11 inline-flex items-center justify-center rounded-sm border border-[#173F32]/30 hover:border-[#173F32] text-[#102D25] text-xs font-bold uppercase tracking-[0.14em] px-7 py-3 transition-colors"
              >
                Why Pishori?
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
