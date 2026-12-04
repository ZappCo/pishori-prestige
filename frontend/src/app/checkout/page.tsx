import React from "react";
import { fetchStoreSettings } from "@/lib/api/data-provider";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout | Pishori Prestige",
};

export default async function CheckoutPage() {
  const settings = await fetchStoreSettings();
  return <CheckoutClient initialSettings={settings} />;
}
