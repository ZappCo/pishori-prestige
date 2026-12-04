"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { BRAND_ASSETS } from "@/lib/image-registry";
import type { StoreSettings } from "@/lib/db/types";

export function HeroSection({ settings }: { settings: StoreSettings }) {
  const headline = settings.hero_headline || "GOOD FOOD BEGINS WITH GREAT RICE.";
  const subheadline =
    settings.hero_subheadline ||
    "Discover the rich aroma, natural elegance and exceptional quality of authentic Pure Mwea Pishori Rice. Carefully selected for every meal worth remembering.";

  return (
    <section className="relative overflow-hidden bg-[#102D25] text-[#FAF8F1]">
      <div className="relative min-h-[78vh] sm:min-h-[84vh] flex items-center">
        {/* LCP Hero Image: fetchpriority="high", no lazy loading */}
        <motion.div
          initial={{ scale: 1.06, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <img
            src={BRAND_ASSETS.heroEditorial.src}
            alt={BRAND_ASSETS.heroEditorial.alt}
            fetchPriority="high"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102D25]/90 via-[#102D25]/65 to-[#102D25]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#102D25]/70 via-transparent to-[#102D25]/25" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 w-full">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.26em] text-[#C5A46D] font-semibold mb-5">
              <span className="w-8 h-[1px] bg-[#C5A46D]" aria-hidden="true" />
              {settings.store_tagline || "Pure by Nature. Prestige in Every Grain."}
            </p>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-tight leading-[1.04] text-[#FAF8F1] text-balance">
              {headline}
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#FAF8F1]/90 leading-relaxed max-w-xl text-pretty">
              {subheadline}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/products/pure-mwea-pishori-rice"
                className="min-h-12 inline-flex items-center gap-2.5 rounded-sm bg-[#C5A46D] hover:bg-[#d3b37d] text-[#102D25] text-xs sm:text-sm font-bold uppercase tracking-[0.14em] px-7 py-3.5 transition-all shadow-md"
              >
                <span>SHOP PURE MWEA RICE</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="#our-story"
                className="min-h-12 inline-flex items-center gap-2 rounded-sm border border-[#FAF8F1]/60 hover:border-[#C5A46D] hover:bg-[#FAF8F1]/10 text-[#FAF8F1] text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] px-7 py-3.5 transition-all"
              >
                <span>DISCOVER OUR STORY</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
