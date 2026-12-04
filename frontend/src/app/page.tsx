import React from "react";
import { fetchAllProducts, fetchStoreSettings } from "@/lib/api/data-provider";
import { HeroSection } from "@/components/home/HeroSection";
import { BrandIntroSection } from "@/components/home/BrandIntroSection";
import { FeaturedProductsSection } from "@/components/home/FeaturedProductsSection";
import { WhyPishoriSection } from "@/components/home/WhyPishoriSection";
import { ExperienceSection } from "@/components/home/ExperienceSection";
import { OriginSection } from "@/components/home/OriginSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { FinalCtaSection } from "@/components/home/FinalCtaSection";
import { ContactSection } from "@/components/home/ContactSection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, settings] = await Promise.all([fetchAllProducts(), fetchStoreSettings()]);

  return (
    <>
      <HeroSection settings={settings} />
      <BrandIntroSection />
      <FeaturedProductsSection products={products} />
      <WhyPishoriSection />
      <ExperienceSection />
      <OriginSection />
      <TestimonialsSection />
      <FinalCtaSection />
      <ContactSection settings={settings} />
    </>
  );
}
