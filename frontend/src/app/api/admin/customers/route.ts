import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/customers");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const db = getDb();
    const customers = db
      .prepare(
        `SELECT u.id, u.email, u.name, u.avatar_url as avatarUrl, u.phone, u.role, u.created_at as createdAt,
                COUNT(o.id) as orderCount,
                COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN o.total_kes ELSE 0 END), 0) as totalSpentKes
         FROM users u
         LEFT JOIN orders o ON o.user_id = u.id
         WHERE u.role = 'customer'
         GROUP BY u.id
         ORDER BY u.id DESC`
      )
      .all();

    return NextResponse.json({ customers });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load customers" }, { status: 500 });
  }
}
