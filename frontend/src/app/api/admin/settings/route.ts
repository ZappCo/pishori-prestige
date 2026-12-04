import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getDb, getStoreSettings } from "@/lib/db";

const settingsUpdateSchema = z.record(z.string(), z.string().max(2000));

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/settings");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    return NextResponse.json({ settings: getStoreSettings() });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/settings");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
    }

    const db = getDb();
    const stmt = db.prepare(
      `INSERT INTO store_settings (key, value, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    );

    db.exec("BEGIN IMMEDIATE");
    try {
      for (const [k, v] of Object.entries(parsed.data)) {
        stmt.run(k, v);
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }

    return NextResponse.json({ settings: getStoreSettings() });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
