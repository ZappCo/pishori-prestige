import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getAllProducts, getDb } from "@/lib/db";
import { adminProductSchema } from "@/lib/validation";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const proxied = await proxyToLaravelIfConfigured(req, `/api/v1/admin/products/${id}`);
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = adminProductSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid update" }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(productId) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const d = parsed.data;
    if (d.slug) {
      const slugConflict = db
        .prepare("SELECT id FROM products WHERE slug = ? AND id != ?")
        .get(d.slug, productId);
      if (slugConflict) {
        return NextResponse.json(
          { error: "Another product already uses this URL slug" },
          { status: 409 }
        );
      }
    }

    db.prepare(
      `UPDATE products SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        subtitle = COALESCE(?, subtitle),
        description = COALESCE(?, description),
        origin_note = COALESCE(?, origin_note),
        storage_info = COALESCE(?, storage_info),
        benefits_json = COALESCE(?, benefits_json),
        faqs_json = COALESCE(?, faqs_json),
        gallery_images_json = COALESCE(?, gallery_images_json),
        featured = COALESCE(?, featured),
        is_active = COALESCE(?, is_active),
        updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      d.name ?? null,
      d.slug ?? null,
      d.subtitle ?? null,
      d.description ?? null,
      d.originNote ?? null,
      d.storageInfo ?? null,
      d.benefits ? JSON.stringify(d.benefits) : null,
      d.faqs ? JSON.stringify(d.faqs) : null,
      d.galleryImages ? JSON.stringify(d.galleryImages) : null,
      d.featured === undefined ? null : d.featured ? 1 : 0,
      d.isActive === undefined ? null : d.isActive ? 1 : 0,
      productId
    );

    return NextResponse.json({ products: getAllProducts(true) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const proxied = await proxyToLaravelIfConfigured(req, `/api/v1/admin/products/${id}`);
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT id, name FROM products WHERE id = ?").get(productId) as
      | { id: number; name: string }
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const orderRef = db
      .prepare("SELECT COUNT(*) as cnt FROM order_items WHERE product_id = ?")
      .get(productId) as { cnt: number };

    if (orderRef.cnt > 0) {
      db.prepare(
        "UPDATE products SET is_active = 0, featured = 0, updated_at = datetime('now') WHERE id = ?"
      ).run(productId);
      return NextResponse.json({
        products: getAllProducts(true),
        deleted: false,
        archived: true,
        message: `${existing.name} has existing order history, so it was archived (hidden from storefront) to preserve order records.`,
      });
    }

    db.prepare("DELETE FROM products WHERE id = ?").run(productId);
    return NextResponse.json({
      products: getAllProducts(true),
      deleted: true,
      archived: false,
      message: `${existing.name} deleted permanently.`,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
