"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Leaf,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Zap,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatKES } from "@/lib/constants";
import type { Product, ProductVariation } from "@/lib/db/types";

export function ProductDetailClient({
  product,
  relatedProducts,
}: {
  product: Product;
  relatedProducts: Product[];
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const { user, demoBypassEnabled, openAuthModal, signInDemoPreview } = useAuth();

  const [selectedVariationId, setSelectedVariationId] = useState<number>(
    product.variations[0]?.id ?? 0
  );
  const [quantity, setQuantity] = useState(1);

  const activeVariation: ProductVariation | undefined =
    product.variations.find((v) => v.id === selectedVariationId) ?? product.variations[0];

  const gallery = useMemo(() => {
    const imgs = new Set<string>();
    if (activeVariation?.imageUrl) imgs.add(activeVariation.imageUrl);
    for (const img of product.galleryImages) imgs.add(img);
    return Array.from(imgs);
  }, [activeVariation, product.galleryImages]);

  const [activeImage, setActiveImage] = useState<string>(gallery[0] || "/images/pishori-pouch-pack.jpg");

  const handleSelectVariation = (v: ProductVariation) => {
    setSelectedVariationId(v.id);
    setQuantity(1);
    setActiveImage(v.imageUrl);
  };

  const handleAddToCart = () => {
    if (!activeVariation) return;
    addItem(product, activeVariation, quantity, true);
  };

  const handleBuyNow = async () => {
    if (!activeVariation) return;
    addItem(product, activeVariation, quantity, false);
    if (!user) {
      if (demoBypassEnabled) {
        const previewUser = await signInDemoPreview("customer");
        if (previewUser) {
          router.push("/checkout");
          return;
        }
      }
      openAuthModal("/checkout");
    } else {
      router.push("/checkout");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 text-xs text-[#242822]/70 flex items-center gap-2">
        <Link href="/" className="hover:text-[#102D25]">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/shop" className="hover:text-[#102D25]">Shop Rice</Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#102D25] font-semibold">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square rounded-md overflow-hidden bg-[#EDE6D8] border border-[#C5A46D]/30 relative">
            <motion.img
              key={activeImage}
              initial={{ opacity: 0.65, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              src={activeImage}
              alt={`${product.name} ${activeVariation?.weightLabel || ""}`}
              className="w-full h-full object-cover"
            />
            {activeVariation && (
              <span className="absolute top-4 left-4 rounded-sm bg-[#102D25]/90 text-[#FAF8F1] px-4 py-1.5 text-xs font-bold uppercase tracking-wider border border-[#C5A46D]/40">
                {activeVariation.weightLabel}
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 gap-3">
            {gallery.slice(0, 5).map((img, i) => (
              <button
                key={`${img}-${i}`}
                type="button"
                onClick={() => setActiveImage(img)}
                aria-label={`View gallery image ${i + 1}`}
                className={`aspect-square rounded-sm overflow-hidden border-2 transition-all cursor-pointer ${
                  activeImage === img
                    ? "border-[#173F32] ring-2 ring-[#C5A46D]/40"
                    : "border-transparent opacity-75 hover:opacity-100"
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info & Variation Controls */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] font-bold">
              {product.subtitle}
            </p>
            <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#102D25] leading-tight">
              {product.name}
            </h1>
            {activeVariation && (
              <p className="mt-2 text-xs text-[#242822]/65 font-mono">
                SKU: {activeVariation.sku} · {product.originNote}
              </p>
            )}
          </div>

          <p className="text-base text-[#242822]/85 leading-relaxed">{product.description}</p>

          {/* Price & Availability */}
          {activeVariation && (
            <div className="py-5 border-y border-[#EDE6D8] flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <span className="font-serif text-4xl font-semibold text-[#102D25] tabular-nums">
                  {formatKES(activeVariation.priceKes)}
                </span>
                <span className="ml-2 text-xs text-[#242822]/65">
                  ({formatKES(Math.round(activeVariation.priceKes / activeVariation.weightKg))} per KG)
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-semibold ${
                  activeVariation.isAvailable
                    ? "bg-[#173F32]/10 text-[#173F32]"
                    : "bg-[#9E2A2B]/10 text-[#9E2A2B]"
                }`}
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                {activeVariation.isAvailable
                  ? `In Stock (${activeVariation.stockQuantity} packs ready)`
                  : "Out of Stock"}
              </span>
            </div>
          )}

          {/* Variation Selector */}
          <div>
            <span className="block text-xs uppercase tracking-[0.16em] font-bold text-[#102D25] mb-3">
              Weight Variation
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {product.variations.map((v) => {
                const selected = v.id === activeVariation?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVariation(v)}
                    className={`min-h-12 rounded-sm border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                      selected
                        ? "bg-[#173F32] text-[#FAF8F1] border-[#173F32] shadow-sm"
                        : "bg-white text-[#102D25] border-[#C5A46D]/40 hover:border-[#173F32]"
                    } ${!v.isAvailable ? "opacity-50" : ""}`}
                  >
                    <span className="block">{v.weightLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add/Buy Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="inline-flex items-center justify-between sm:justify-start rounded-sm border border-[#173F32]/25 bg-white px-2 h-12">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-sm hover:bg-[#EDE6D8] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(activeVariation?.stockQuantity ?? 99, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-sm hover:bg-[#EDE6D8] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!activeVariation?.isAvailable}
                onClick={handleAddToCart}
                className="flex-1 min-h-12 inline-flex items-center justify-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs sm:text-sm font-bold uppercase tracking-[0.12em] px-6 py-3 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#C5A46D]" aria-hidden="true" />
                <span>
                  Add to Cart — {activeVariation ? formatKES(activeVariation.priceKes * quantity) : ""}
                </span>
              </button>
            </div>

            <button
              type="button"
              disabled={!activeVariation?.isAvailable}
              onClick={handleBuyNow}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-sm bg-[#C5A46D] hover:bg-[#d3b37d] text-[#102D25] text-xs sm:text-sm font-bold uppercase tracking-[0.14em] px-6 py-3 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Zap className="w-4 h-4" aria-hidden="true" />
              <span>Buy Now</span>
            </button>
          </div>

          {/* Editorial Icon Benefits Strip (matching reference aesthetic) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
            {[
              { icon: Leaf, label: "Single-Origin Mwea" },
              { icon: Sparkles, label: "Natural Aroma" },
              { icon: Package, label: "Sealed Freshness" },
              { icon: ShieldCheck, label: "Quality Selected" },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.label}
                  className="rounded-sm border border-[#C5A46D]/30 bg-white px-3 py-3 text-center flex flex-col items-center gap-1.5"
                >
                  <Icon className="w-4 h-4 text-[#173F32]" aria-hidden="true" />
                  <span className="text-[11px] font-semibold text-[#102D25]">{b.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Benefits, Storage & FAQ */}
      <div className="mt-16 pt-14 border-t border-[#EDE6D8] grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-8">
          <div className="rounded-sm bg-white border border-[#C5A46D]/25 p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#102D25]">Product Benefits</h2>
            <ul className="space-y-3 text-sm text-[#242822]/85">
              {product.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#173F32] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-sm bg-[#EDE6D8]/60 border border-[#C5A46D]/25 p-6 sm:p-8 space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-[#102D25]">Storage Information</h2>
            <p className="text-sm text-[#242822]/85 leading-relaxed">{product.storageInfo}</p>
          </div>
        </div>

        {/* Accessible Native <details> FAQ Accordion */}
        <section className="lg:col-span-7" aria-labelledby="pdp-faq-heading">
          <h2 id="pdp-faq-heading" className="font-serif text-3xl font-semibold text-[#102D25] mb-6">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {product.faqs.map((faq) => (
              <details
                key={faq.question}
                className="pishori-faq group rounded-sm bg-white border border-[#C5A46D]/25 px-6 py-4"
              >
                <summary className="flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[#102D25]">
                  <span>{faq.question}</span>
                  <ChevronDown
                    className="w-4 h-4 text-[#173F32] shrink-0 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="pt-3 text-sm text-[#242822]/80 leading-relaxed">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </section>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-14 border-t border-[#EDE6D8]">
          <h2 className="font-serif text-3xl font-semibold text-[#102D25] mb-8">
            Explore Other Pishori Selections
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {relatedProducts.map((rel) => {
              const minVar = rel.variations[0];
              return (
                <Link
                  key={rel.id}
                  href={`/products/${rel.slug}`}
                  className="flex flex-col sm:flex-row gap-5 rounded-sm bg-white border border-[#C5A46D]/25 p-5 hover:shadow-md transition-shadow"
                >
                  <img
                    src={rel.galleryImages[0] || "/images/pishori-pouch-pack.jpg"}
                    alt={rel.name}
                    loading="lazy"
                    className="w-full sm:w-36 h-36 rounded-sm object-cover shrink-0"
                  />
                  <div className="flex flex-col justify-center">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-[#C5A46D] font-bold">
                      {rel.subtitle}
                    </span>
                    <h3 className="mt-1 font-serif text-2xl font-semibold text-[#102D25]">
                      {rel.name}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#242822]/75 line-clamp-2">{rel.description}</p>
                    {minVar && (
                      <p className="mt-3 text-xs font-bold text-[#173F32]">
                        From {formatKES(minVar.priceKes)} · {rel.variations.map((v) => v.weightLabel).join(", ")}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
