import { NextResponse } from "next/server";
import { getStoreSettings } from "@/lib/db";
import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/settings");
  if (proxied) return proxied;
  try {
    const settings = getStoreSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load store settings" },
      { status: 500 }
    );
  }
}
