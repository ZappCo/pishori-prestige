"use client";

import React, { useState } from "react";
import { Loader2, Mail, MapPin, Phone, Send } from "lucide-react";
import { ScrollReveal } from "@/components/ui/MotionPrimitives";
import { useToast } from "@/context/ToastContext";
import type { StoreSettings } from "@/lib/db/types";

export function ContactSection({ settings }: { settings: StoreSettings }) {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Please review your details and try again.", "error");
        return;
      }
      showToast(data.message || "Inquiry sent successfully.");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch {
      showToast("Unable to send inquiry right now.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-20 sm:py-28 bg-[#FAF8F1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <ScrollReveal className="lg:col-span-5 space-y-5">
            <p className="text-xs uppercase tracking-[0.24em] text-[#C5A46D] font-bold">
              Customer Concierge &amp; Bulk Inquiries
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#102D25]">
              Get in Touch.
            </h2>
            <p className="text-sm sm:text-base text-[#242822]/80 leading-relaxed">
              Questions about pack weights, corporate gifting, restaurant supply, or an existing
              order? Send us a message and our team will reply promptly.
            </p>

            <div className="pt-4 space-y-4 text-sm text-[#102D25]">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#C5A46D] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Email</p>
                  <p className="text-[#242822]/75 break-all">{settings.contact_email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#C5A46D] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Phone</p>
                  <p className="text-[#242822]/75">{settings.contact_phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#C5A46D] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Sourcing &amp; Dispatch</p>
                  <p className="text-[#242822]/75">{settings.store_address}</p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="rounded-md bg-white border border-[#C5A46D]/30 p-6 sm:p-10 shadow-xs space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-wider text-[#102D25] mb-1.5">
                    Full Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm text-[#242822]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-wider text-[#102D25] mb-1.5">
                    Email Address <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm text-[#242822]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#102D25] mb-1.5">
                  Phone Number (Optional)
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XX XXX XXX"
                  className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm text-[#242822]"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold uppercase tracking-wider text-[#102D25] mb-1.5">
                  Message <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] p-4 text-sm text-[#242822]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-12 inline-flex items-center justify-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-[0.14em] px-8 py-3.5 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 text-[#C5A46D]" aria-hidden="true" />
                )}
                <span>{submitting ? "Sending..." : "Send Message"}</span>
              </button>
            </form>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
