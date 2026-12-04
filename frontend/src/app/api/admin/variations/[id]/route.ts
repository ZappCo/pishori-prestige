import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getAllProducts, getDb } from "@/lib/db";
import { adminVariationSchema } from "@/lib/validation";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const proxied = await proxyToLaravelIfConfigured(req, `/api/v1/admin/variations/${id}`);
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const variationId = Number(id);
    if (!Number.isInteger(variationId) || variationId <= 0) {
      return NextResponse.json({ error: "Invalid variation ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = adminVariationSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid variation update" }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM product_variations WHERE id = ?").get(variationId);
    if (!existing) {
      return NextResponse.json({ error: "Variation not found" }, { status: 404 });
    }

    const d = parsed.data;
    db.prepare(
      `UPDATE product_variations SET
        weight_label = COALESCE(?, weight_label),
        weight_kg = COALESCE(?, weight_kg),
        sku = COALESCE(?, sku),
        price_kes = COALESCE(?, price_kes),
        stock_quantity = COALESCE(?, stock_quantity),
        is_available = COALESCE(?, is_available),
        image_url = COALESCE(?, image_url),
        sort_order = COALESCE(?, sort_order),
        updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      d.weightLabel ?? null,
      d.weightKg ?? null,
      d.sku ?? null,
      d.priceKes ?? null,
      d.stockQuantity ?? null,
      d.isAvailable === undefined ? null : d.isAvailable ? 1 : 0,
      d.imageUrl ?? null,
      d.sortOrder ?? null,
      variationId
    );

    return NextResponse.json({ products: getAllProducts(true) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update variation" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const proxied = await proxyToLaravelIfConfigured(req, `/api/v1/admin/variations/${id}`);
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const variationId = Number(id);
    const db = getDb();
    db.prepare("DELETE FROM product_variations WHERE id = ?").run(variationId);
    return NextResponse.json({ products: getAllProducts(true) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete variation" }, { status: 500 });
  }
}
