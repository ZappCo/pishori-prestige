"use client";

import React from "react";
import { Sparkles, MapPin, ShieldCheck, Utensils } from "lucide-react";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { BRAND_ASSETS } from "@/lib/image-registry";

const PILLARS = [
  {
    icon: MapPin,
    title: "Authentic Mwea Origin",
    description:
      "Grown in the mineral-rich plains of Kirinyaga County, where altitude and irrigation give true Pishori its celebrated profile.",
  },
  {
    icon: Sparkles,
    title: "Signature Natural Aroma",
    description:
      "Fragrant from the first rinse to the dinner table—pure aromatic Basmati 370 grains without artificial scenting or blending.",
  },
  {
    icon: ShieldCheck,
    title: "Carefully Sorted & Cleaned",
    description:
      "Meticulously graded to preserve intact slender grains, minimizing broken rice and foreign matter for clean kitchen prep.",
  },
  {
    icon: Utensils,
    title: "Packs for Every Kitchen",
    description:
      "Available in convenient 1 KG, 2 KG, and 5 KG kitchen pouches as well as 10 KG, 25 KG, and 50 KG family and hospitality sacks.",
  },
];

export function WhyPishoriSection() {
  return (
    <section id="why-pishori" className="py-20 sm:py-28 bg-[#173F32] text-[#FAF8F1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <ScrollReveal className="lg:col-span-6 space-y-6">
            <p className="text-xs uppercase tracking-[0.24em] text-[#C5A46D] font-bold">
              Why Choose Pishori Prestige
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight text-balance">
              Purity You Can Smell Before the Lid Even Lifts.
            </h2>
            <p className="text-base text-[#FAF8F1]/85 leading-relaxed max-w-xl">
              Much of the rice sold as Pishori is diluted along the supply chain. We uphold
              single-variety integrity so every grain cooks tall, tender, and distinct.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-sm bg-[#102D25]/70 border border-[#C5A46D]/25 p-5 space-y-2.5"
                  >
                    <Icon className="w-5 h-5 text-[#C5A46D]" aria-hidden="true" />
                    <h3 className="font-serif text-xl font-semibold text-[#FAF8F1]">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#FAF8F1]/75 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="lg:col-span-6">
            <div className="rounded-md overflow-hidden border border-[#C5A46D]/35 bg-[#102D25] aspect-[4/3] group">
              <img
                src={BRAND_ASSETS.uncookedGrainsMacro.src}
                alt={BRAND_ASSETS.uncookedGrainsMacro.alt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
