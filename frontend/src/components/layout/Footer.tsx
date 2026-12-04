"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone, Clock } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/context/ToastContext";
import type { StoreSettings } from "@/lib/db/types";

export function Footer({ settings }: { settings: StoreSettings }) {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Unable to subscribe.", "error");
      } else {
        showToast(data.message || "Subscribed successfully.");
        setEmail("");
      }
    } catch {
      showToast("Network error while subscribing.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#102D25] text-[#FAF8F1] border-t border-[#C5A46D]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand & Newsletter */}
          <div className="lg:col-span-5 space-y-5">
            <BrandLogo variant="light" showTagline />
            <p className="text-sm text-[#FAF8F1]/80 max-w-md leading-relaxed">
              Dedicated to unblended, pure Mwea Pishori rice selected for natural aroma, slender
              grain elegance, and effortless everyday cooking across Kenya.
            </p>

            <form onSubmit={handleSubscribe} className="pt-2 max-w-md">
              <label htmlFor="footer-newsletter" className="block text-xs uppercase tracking-[0.16em] text-[#C5A46D] font-semibold mb-2">
                Harvest Notes &amp; Restock Alerts
              </label>
              <div className="flex gap-2">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 min-h-11 rounded-sm bg-[#173F32] border border-[#C5A46D]/35 px-4 text-sm text-[#FAF8F1] placeholder:text-[#FAF8F1]/50"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  aria-label="Subscribe to newsletter"
                  className="min-h-11 px-5 rounded-sm bg-[#C5A46D] hover:bg-[#b5935c] text-[#102D25] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>Join</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.18em] text-[#C5A46D] font-semibold">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAF8F1]/80">
              <li><Link href="/" className="hover:text-[#C5A46D] transition-colors">Home</Link></li>
              <li><Link href="/shop" className="hover:text-[#C5A46D] transition-colors">Shop Rice</Link></li>
              <li><Link href="/products/pure-mwea-pishori-rice" className="hover:text-[#C5A46D] transition-colors">Pure Mwea Pishori</Link></li>
              <li><Link href="/#our-story" className="hover:text-[#C5A46D] transition-colors">Our Story</Link></li>
              <li><Link href="/#why-pishori" className="hover:text-[#C5A46D] transition-colors">Why Pishori?</Link></li>
              <li><Link href="/account" className="hover:text-[#C5A46D] transition-colors">My Account</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.18em] text-[#C5A46D] font-semibold">
              Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAF8F1]/80">
              <li><Link href="/policies/shipping" className="hover:text-[#C5A46D] transition-colors">Delivery Policy</Link></li>
              <li><Link href="/policies/privacy" className="hover:text-[#C5A46D] transition-colors">Privacy Policy</Link></li>
              <li><Link href="/policies/terms" className="hover:text-[#C5A46D] transition-colors">Terms of Service</Link></li>
              <li><Link href="/cart" className="hover:text-[#C5A46D] transition-colors">Shopping Cart</Link></li>
            </ul>
          </div>

          {/* Contact Details (Admin-configurable, never fabricated) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.18em] text-[#C5A46D] font-semibold">
              Contact &amp; Dispatch
            </h3>
            <ul className="space-y-3 text-sm text-[#FAF8F1]/80">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#C5A46D] shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-all">{settings.contact_email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#C5A46D] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{settings.contact_phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C5A46D] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{settings.store_address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#C5A46D] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{settings.support_hours}</span>
              </li>
            </ul>
            <div className="pt-2 flex items-center gap-4 text-xs uppercase tracking-wider text-[#C5A46D]">
              {settings.social_instagram && (
                <a href={settings.social_instagram} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  Instagram
                </a>
              )}
              {settings.social_facebook && (
                <a href={settings.social_facebook} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  Facebook
                </a>
              )}
              {settings.social_whatsapp && (
                <a href={settings.social_whatsapp} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#FAF8F1]/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FAF8F1]/60">
          <p>&copy; {new Date().getFullYear()} {settings.store_name}. All rights reserved.</p>
          <p>
            Editorial and product photography shown on this storefront are illustrative visual assets replaceable from the Admin Dashboard.
          </p>
        </div>
      </div>
    </footer>
  );
}
