import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { getDb, getOrderByNumber, getStoreSettings } from "@/lib/db";
import { sendOrderEmail } from "@/lib/email/mailer";
import { adminOrderStatusSchema } from "@/lib/validation";
import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const proxied = await proxyToLaravelIfConfigured(
    req,
    `/api/v1/admin/orders/${encodeURIComponent(orderNumber)}`
  );
  if (proxied) return proxied;
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = adminOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
    }

    const order = getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }


    let nextPaymentStatus = parsed.data.paymentStatus ?? order.paymentStatus;
    let nextStatus = parsed.data.status ?? order.status;

    if (parsed.data.status === "Paid" && !parsed.data.paymentStatus) {
      nextPaymentStatus = "paid";
    } else if (parsed.data.status === "Pending Payment" && !parsed.data.paymentStatus) {
      nextPaymentStatus = "unpaid";
    }
    if (
      parsed.data.paymentStatus === "paid" &&
      !parsed.data.status &&
      order.status === "Pending Payment"
    ) {
      nextStatus = "Paid";
    } else if (
      (parsed.data.paymentStatus === "unpaid" ||
        parsed.data.paymentStatus === "pending" ||
        parsed.data.paymentStatus === "failed") &&
      !parsed.data.status &&
      order.status === "Paid"
    ) {
      nextStatus = "Pending Payment";
    }



    const db = getDb();
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(
        "UPDATE orders SET status = ?, payment_status = ?, updated_at = datetime('now') WHERE order_number = ?"
      ).run(nextStatus, nextPaymentStatus, orderNumber);

      db.exec("COMMIT");
    } catch (txErr) {
      db.exec("ROLLBACK");
      throw txErr;
    }

    const updated = getOrderByNumber(orderNumber)!;
    const paymentChanged = updated.paymentStatus !== order.paymentStatus;
    await sendOrderEmail({
      order: updated,
      subject: paymentChanged
        ? `Pishori Prestige — Order ${updated.orderNumber} payment ${updated.paymentStatus.toUpperCase()}`
        : `Pishori Prestige — Order ${updated.orderNumber} is now ${updated.status}`,
      headline: paymentChanged
        ? `Payment status updated to ${updated.paymentStatus.toUpperCase()} (${updated.status}).`
        : `Your order status has been updated to ${updated.status}.`,
      bodyText: `We are keeping you informed at every step. Track your order anytime from your Pishori Prestige account dashboard.`,
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update order status" }, { status: 500 });
  }
}
