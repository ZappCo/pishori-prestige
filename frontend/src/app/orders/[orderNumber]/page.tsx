import React from "react";
import { notFound, redirect } from "next/navigation";
import { fetchAdminUser, fetchCurrentUser, fetchOrderByNumber } from "@/lib/api/data-provider";
import { OrderDetailClient } from "@/components/orders/OrderDetailClient";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const [user, adminUser] = await Promise.all([fetchCurrentUser(), fetchAdminUser()]);
  if (!user && !adminUser) {
    redirect("/account");
  }

  const { orderNumber } = await params;
  const order = await fetchOrderByNumber(orderNumber);
  if (!order) {
    notFound();
  }

  if (order.userId !== user?.id && user?.role !== "admin" && !adminUser) {
    notFound();
  }

  return <OrderDetailClient initialOrder={order} />;
}
