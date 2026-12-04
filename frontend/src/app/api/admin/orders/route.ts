import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getAllOrders } from "@/lib/db";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/orders");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;
    const orders = getAllOrders({ status, search });
    return NextResponse.json({ orders });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}
