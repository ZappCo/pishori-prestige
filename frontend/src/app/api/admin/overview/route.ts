import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/admin/overview");
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const db = getDb();

    const revenueRow = db
      .prepare("SELECT COALESCE(SUM(total_kes), 0) as total FROM orders WHERE payment_status = 'paid' AND status != 'Cancelled'")
      .get() as { total: number };

    const totalOrdersRow = db.prepare("SELECT COUNT(*) as c FROM orders").get() as { c: number };
    const pendingOrdersRow = db
      .prepare("SELECT COUNT(*) as c FROM orders WHERE status IN ('Pending Payment', 'Paid', 'Processing', 'Ready for Dispatch', 'Out for Delivery')")
      .get() as { c: number };
    const completedOrdersRow = db
      .prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'Delivered'")
      .get() as { c: number };
    const cancelledOrdersRow = db
      .prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'Cancelled'")
      .get() as { c: number };
    const customersRow = db
      .prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'")
      .get() as { c: number };

    const lowStockVariations = db
      .prepare(
        `SELECT v.id, v.sku, v.weight_label as weightLabel, v.stock_quantity as stockQuantity,
                v.price_kes as priceKes, v.image_url as imageUrl, p.name as productName
         FROM product_variations v
         JOIN products p ON p.id = v.product_id
         WHERE v.stock_quantity <= 20
         ORDER BY v.stock_quantity ASC`
      )
      .all();

    const recentEmails = db
      .prepare("SELECT * FROM email_logs ORDER BY id DESC LIMIT 25")
      .all();

    const contactInquiries = db
      .prepare(
        "SELECT id, name, email, phone, message, created_at FROM contact_inquiries ORDER BY id DESC LIMIT 50"
      )
      .all();

    // Monthly series from actual orders (Jan-Dec of current year)
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyRows = db
      .prepare(
        `SELECT strftime('%m', created_at) as m,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_kes ELSE 0 END), 0) as paidKes,
                COALESCE(SUM(CASE WHEN payment_status != 'paid' AND status != 'Cancelled' THEN total_kes ELSE 0 END), 0) as pendingKes
         FROM orders
         WHERE strftime('%Y', created_at) = strftime('%Y', 'now')
         GROUP BY m`
      )
      .all() as unknown as { m: string; paidKes: number; pendingKes: number }[];

    const monthMap = new Map(monthlyRows.map((r) => [Number(r.m), r]));
    const monthlySeries = months.map((label, idx) => {
      const row = monthMap.get(idx + 1);
      return {
        month: label,
        paidKes: row?.paidKes ?? 0,
        pendingKes: row?.pendingKes ?? 0,
      };
    });

    // Top selling variations from actual orders, falling back to active catalog items when 0 orders
    const topFromOrders = db
      .prepare(
        `SELECT oi.variation_id as id, oi.product_name as productName, oi.weight_label as weightLabel,
                oi.sku, oi.image_url as imageUrl,
                SUM(oi.quantity) as totalSold, SUM(oi.line_total_kes) as totalRevenueKes,
                COALESCE(v.stock_quantity, 0) as stockQuantity
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         LEFT JOIN product_variations v ON v.id = oi.variation_id
         WHERE o.status != 'Cancelled'
         GROUP BY oi.variation_id, oi.product_name, oi.weight_label, oi.sku, oi.image_url
         ORDER BY totalSold DESC
         LIMIT 5`
      )
      .all();

    const catalogFallback = db
      .prepare(
        `SELECT v.id, p.name as productName, v.weight_label as weightLabel, v.sku,
                v.image_url as imageUrl, 0 as totalSold, 0 as totalRevenueKes,
                v.stock_quantity as stockQuantity
         FROM product_variations v
         JOIN products p ON p.id = v.product_id
         ORDER BY v.sort_order ASC, v.id ASC
         LIMIT 5`
      )
      .all();

    const countyBreakdown = db
      .prepare(
        `SELECT county, COUNT(*) as orderCount, COALESCE(SUM(total_kes), 0) as totalKes
         FROM orders
         WHERE status != 'Cancelled'
         GROUP BY county
         ORDER BY orderCount DESC
         LIMIT 4`
      )
      .all();

    return NextResponse.json({
      metrics: {
        totalRevenueKes: revenueRow.total,
        totalOrders: totalOrdersRow.c,
        pendingOrders: pendingOrdersRow.c,
        completedOrders: completedOrdersRow.c,
        cancelledOrders: cancelledOrdersRow.c,
        totalCustomers: customersRow.c,
        lowStockCount: lowStockVariations.length,
      },
      lowStockVariations,
      recentEmails,
      contactInquiries,
      monthlySeries,
      topProducts: topFromOrders.length > 0 ? topFromOrders : catalogFallback,
      countyBreakdown,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load admin overview" }, { status: 500 });
  }
}
