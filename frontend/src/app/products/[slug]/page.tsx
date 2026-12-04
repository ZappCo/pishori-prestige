import React from "react";
import { notFound } from "next/navigation";
import { fetchAllProducts, fetchProductBySlug } from "@/lib/api/data-provider";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const all = await fetchAllProducts();
  const relatedProducts = all.filter((p) => p.id !== product.id);

  return <ProductDetailClient product={product} relatedProducts={relatedProducts} />;
}
