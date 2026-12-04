"use client";

import React from "react";
import Link from "next/link";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { BRAND_ASSETS } from "@/lib/image-registry";

export function ExperienceSection() {
  return (
    <section className="py-20 sm:py-28 bg-[#FAF8F1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <ScrollReveal className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-md overflow-hidden border border-[#C5A46D]/30 bg-[#EDE6D8] aspect-[4/3] group">
              <img
                src={BRAND_ASSETS.lifestyleMeal.src}
                alt={BRAND_ASSETS.lifestyleMeal.alt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="lg:col-span-5 order-1 lg:order-2 space-y-6">
            <p className="text-xs uppercase tracking-[0.24em] text-[#C5A46D] font-bold">
              The Pishori Experience
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#102D25] leading-tight">
              From Weekday Suppers to Sunday Feasts.
            </h2>
            <p className="text-base text-[#242822]/85 leading-relaxed">
              Great rice elevates everything around it. Serve it steamed beside slow-braised Kenyan
              beef stew, sauteed sukuma wiki, and crisp kachumbari—or build fragrant coastal pilau
              and festive biryani where every grain stays separate and light.
            </p>
            <ul className="space-y-2.5 text-sm text-[#102D25] font-medium">
              <li className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#C5A46D]" aria-hidden="true" />
                Steams fluffy and distinct in 15–18 minutes
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#C5A46D]" aria-hidden="true" />
                Absorbs spices evenly without turning mushy
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#C5A46D]" aria-hidden="true" />
                Reheats cleanly while retaining natural aroma
              </li>
            </ul>
            <div className="pt-2">
              <Link
                href="/products/pure-mwea-pishori-rice"
                className="min-h-11 inline-flex items-center justify-center rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-[0.14em] px-7 py-3 transition-colors"
              >
                Choose Your Pack Size
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
