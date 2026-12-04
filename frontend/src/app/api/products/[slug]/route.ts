import { NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/db";
import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const proxied = await proxyToLaravelIfConfigured(req, `/api/v1/products/${encodeURIComponent(slug)}`);
  if (proxied) return proxied;
  try {
    const product = getProductBySlug(slug, false);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load product" },
      { status: 500 }
    );
  }
}
