"use client";

import React from "react";
import { Star } from "lucide-react";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";

const SAMPLE_REVIEWS = [
  {
    name: "Wanjiru N.",
    location: "Nairobi",
    pack: "10 KG Sack",
    quote:
      "The moment you rinse the grains, the unmistakable Mwea fragrance fills the kitchen. Every grain cooks separate and light—no clumping at all.",
  },
  {
    name: "Hassan A.",
    location: "Mombasa",
    pack: "25 KG Sack",
    quote:
      "We switched to Pishori Prestige for our weekend biryani and pilau. The elongation and spice absorption are consistently impressive.",
  },
  {
    name: "Grace M.",
    location: "Nakuru",
    pack: "5 KG Pouch",
    quote:
      "Cleanly sorted with zero stray husks, and ordering the exact pack size with M-Pesa checkout was effortless.",
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-20 sm:py-28 bg-[#FAF8F1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs uppercase tracking-[0.24em] text-[#C5A46D] font-bold">
            From Kitchens Across Kenya
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-5xl font-semibold text-[#102D25]">
            Loved for Aroma &amp; Consistency.
          </h2>
          <p className="mt-2 text-xs text-[#242822]/60">
            Representative customer feedback illustrating typical household and culinary experiences.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_REVIEWS.map((review, idx) => (
            <ScrollReveal key={review.name} delay={idx * 0.08}>
              <article className="h-full rounded-sm bg-white border border-[#C5A46D]/25 p-7 flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex items-center gap-1 text-[#C5A46D] mb-4" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#C5A46D]" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className="font-serif text-xl text-[#102D25] leading-relaxed">
                    &ldquo;{review.quote}&rdquo;
                  </blockquote>
                </div>

                <div className="mt-6 pt-4 border-t border-[#EDE6D8] flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#102D25]">{review.name}</p>
                    <p className="text-[#242822]/65">{review.location}</p>
                  </div>
                  <span className="rounded-sm bg-[#EDE6D8] px-3 py-1 font-semibold text-[#173F32]">
                    {review.pack}
                  </span>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
