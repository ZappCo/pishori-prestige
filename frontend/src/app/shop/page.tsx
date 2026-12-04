import React from "react";
import { fetchAllProducts } from "@/lib/api/data-provider";
import { ShopCatalogClient } from "@/components/product/ShopCatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop Pure Mwea Pishori Rice | Pishori Prestige",
  description:
    "Browse Pure Mwea Pishori Rice in 1 KG, 2 KG, 5 KG, 10 KG, 25 KG, and 50 KG packs.",
};

export default async function ShopPage() {
  const products = await fetchAllProducts();
  return <ShopCatalogClient products={products} />;
}
