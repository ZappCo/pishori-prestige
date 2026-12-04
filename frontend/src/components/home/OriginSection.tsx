"use client";

import React from "react";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { BRAND_ASSETS } from "@/lib/image-registry";

export function OriginSection() {
  return (
    <section id="our-story" className="py-20 sm:py-28 bg-[#EDE6D8]/60 border-y border-[#C5A46D]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="max-w-3xl mx-auto text-center mb-12">
          <p className="text-xs uppercase tracking-[0.24em] text-[#173F32] font-bold">
            Our Story &amp; Origin
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-5xl font-semibold text-[#102D25]">
            Rooted in the Fertile Plains of Mwea.
          </h2>
          <p className="mt-4 text-base text-[#242822]/85 leading-relaxed">
            Beneath the morning mist of Mount Kenya, mineral-rich rivers feed the irrigated
            paddies of Kirinyaga County. Here, seasonal temperature shifts and volcanic clay soils
            cultivate the delicate aroma that makes genuine Mwea Pishori unmistakable.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.1}>
          <figure className="rounded-md overflow-hidden border border-[#C5A46D]/35 bg-[#102D25] shadow-sm">
            <div className="aspect-[16/9] sm:aspect-[21/9] overflow-hidden">
              <img
                src={BRAND_ASSETS.mweaLandscape.src}
                alt={BRAND_ASSETS.mweaLandscape.alt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="px-6 py-3.5 bg-white text-xs text-[#242822]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#EDE6D8]">
              <span>Mwea Plains Inspiration — Kirinyaga County, Kenya</span>
              <span className="italic">{BRAND_ASSETS.mweaLandscape.caption}</span>
            </figcaption>
          </figure>
        </ScrollReveal>
      </div>
    </section>
  );
}
