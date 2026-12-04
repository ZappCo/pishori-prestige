import { NextResponse } from "next/server";
import { AuthError, getAdminUser, requireUser } from "@/lib/auth/session";
import { getOrderByNumber } from "@/lib/db";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(
  req: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const proxied = await proxyToLaravelIfConfigured(
    req,
    `/api/v1/orders/${encodeURIComponent(orderNumber)}`
  );
  if (proxied) return proxied;
  try {
    const [user, adminUser] = await Promise.all([requireUser(), getAdminUser()]);
    const order = getOrderByNumber(orderNumber);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.userId !== user.id && user.role !== "admin" && !adminUser) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ order });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}
