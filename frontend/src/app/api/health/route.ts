import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/health");
  if (proxied) return proxied;
  try {
    const db = getDb();
    const row = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
    return NextResponse.json({ status: "ok", productsSeeded: row.count });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
