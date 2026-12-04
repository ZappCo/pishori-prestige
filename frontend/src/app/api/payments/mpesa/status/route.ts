import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth/session";
import { getOrderByNumber } from "@/lib/db";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/payments/mpesa/status");
  if (proxied) return proxied;
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber");
    if (!orderNumber) {
      return NextResponse.json({ error: "orderNumber is required" }, { status: 400 });
    }

    const order = getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.userId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      latestPayment: order.payments?.[0] ?? null,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to check payment status" }, { status: 500 });
  }
}
