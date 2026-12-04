import React from "react";
import { fetchCurrentUser, fetchUserAddresses, fetchUserOrders } from "@/lib/api/data-provider";
import { AccountClient } from "@/components/account/AccountClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Account | Pishori Prestige",
};

export default async function AccountPage() {
  const user = await fetchCurrentUser();
  const [orders, addresses] = user
    ? await Promise.all([fetchUserOrders(user.id), fetchUserAddresses(user.id)])
    : [[], []];

  return <AccountClient initialOrders={orders} initialAddresses={addresses} />;
}
