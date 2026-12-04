import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getAllProducts, getDb } from "@/lib/db";
import { adminProductSchema } from "@/lib/validation";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/products");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    return NextResponse.json({ products: getAllProducts(true) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/products");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = adminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid product" }, { status: 400 });
    }

    const d = parsed.data;
    const db = getDb();
    const res = db
      .prepare(
        `INSERT INTO products (
          slug, name, subtitle, description, origin_note, storage_info,
          benefits_json, faqs_json, gallery_images_json, featured, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.slug,
        d.name,
        d.subtitle,
        d.description,
        d.originNote,
        d.storageInfo,
        JSON.stringify(d.benefits),
        JSON.stringify(d.faqs),
        JSON.stringify(d.galleryImages),
        d.featured ? 1 : 0,
        d.isActive ? 1 : 0
      );

    return NextResponse.json({ id: Number(res.lastInsertRowid), products: getAllProducts(true) }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product" },
      { status: 500 }
    );
  }
}
