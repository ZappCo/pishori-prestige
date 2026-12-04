"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";

export function FinalCtaSection() {
  return (
    <section className="py-20 sm:py-24 bg-[#173F32] text-[#FAF8F1] relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <ScrollReveal>
          <p className="text-xs uppercase tracking-[0.26em] text-[#C5A46D] font-bold">
            Pure by Nature. Prestige in Every Grain.
          </p>
          <h2 className="mt-4 font-serif text-4xl sm:text-6xl font-semibold leading-tight text-balance">
            Bring home the goodness of Pure Mwea.
          </h2>
          <p className="mt-4 text-base text-[#FAF8F1]/80 max-w-xl mx-auto">
            Select from 1 KG tasting pouches up to 50 KG family sacks and complete your order
            securely online.
          </p>
          <div className="mt-8">
            <Link
              href="/shop"
              className="min-h-12 inline-flex items-center gap-2.5 rounded-sm bg-[#C5A46D] hover:bg-[#d3b37d] text-[#102D25] text-xs sm:text-sm font-bold uppercase tracking-[0.16em] px-8 py-4 transition-colors shadow-md"
            >
              <span>SHOP NOW</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
