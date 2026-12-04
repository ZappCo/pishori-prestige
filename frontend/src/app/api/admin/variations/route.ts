import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getAllProducts, getDb } from "@/lib/db";
import { adminVariationSchema } from "@/lib/validation";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function POST(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/variations");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = adminVariationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid variation" }, { status: 400 });
    }

    const d = parsed.data;
    const db = getDb();
    db.prepare(
      `INSERT INTO product_variations (
        product_id, weight_label, weight_kg, sku, price_kes, stock_quantity, is_available, image_url, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      d.productId,
      d.weightLabel,
      d.weightKg,
      d.sku,
      d.priceKes,
      d.stockQuantity,
      d.isAvailable ? 1 : 0,
      d.imageUrl,
      d.sortOrder
    );

    return NextResponse.json({ products: getAllProducts(true) }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create variation" },
      { status: 500 }
    );
  }
}
