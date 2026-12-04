import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchStoreSettings } from "@/lib/api/data-provider";
import { formatKES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const settings = await fetchStoreSettings();

  if (type === "shipping") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-6">
        <h1 className="font-serif text-4xl font-semibold text-[#102D25]">Delivery Policy</h1>
        <p className="text-sm text-[#242822]/85 leading-relaxed">
          Delivery charges are configured transparently at checkout based on your selected Kenyan
          county and dispatch option: Nairobi &amp; Environs Courier (
          {formatKES(Number(settings.delivery_nairobi_fee || 250))}), Regional County Courier (
          {formatKES(Number(settings.delivery_upcountry_fee || 450))}), or Collection Point Pickup
          ({formatKES(Number(settings.delivery_pickup_fee || 0))}). Orders of{" "}
          {formatKES(Number(settings.free_delivery_threshold_kes || 10000))} or more qualify for
          complimentary delivery.
        </p>
        <Link href="/shop" className="inline-block text-xs font-bold uppercase tracking-wider text-[#173F32] underline">
          Return to Shop
        </Link>
      </div>
    );
  }

  if (type === "privacy") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-6">
        <h1 className="font-serif text-4xl font-semibold text-[#102D25]">Privacy Policy</h1>
        <p className="text-sm text-[#242822]/85 leading-relaxed">
          Pishori Prestige uses Google Authentication solely to verify your identity, maintain
          your order history, save delivery preferences, and dispatch order status notifications.
          Payment credentials such as M-Pesa PINs are never collected or stored by our servers.
        </p>
        <Link href="/" className="inline-block text-xs font-bold uppercase tracking-wider text-[#173F32] underline">
          Return Home
        </Link>
      </div>
    );
  }

  if (type === "terms") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-6">
        <h1 className="font-serif text-4xl font-semibold text-[#102D25]">Terms of Service</h1>
        <p className="text-sm text-[#242822]/85 leading-relaxed">
          All order prices and stock availability are validated server-side upon checkout. Orders
          enter fulfillment only after verified payment confirmation from the configured payment
          provider.
        </p>
        <Link href="/" className="inline-block text-xs font-bold uppercase tracking-wider text-[#173F32] underline">
          Return Home
        </Link>
      </div>
    );
  }

  notFound();
}
