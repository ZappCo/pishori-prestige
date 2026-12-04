import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth/session";
import { getDb, getOrderByNumber, getStoreSettings } from "@/lib/db";
import { initiateMpesaStkPush } from "@/lib/payments/mpesa";
import { normalizeKenyanPhone, stkPushSchema } from "@/lib/validation";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function POST(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/payments/mpesa/stk-push");
  if (proxied) return proxied;
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = stkPushSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
    }

    const settings = getStoreSettings();
    if (settings.mpesa_enabled !== "true") {
      return NextResponse.json(
        { error: "M-Pesa payments are currently disabled in store settings." },
        { status: 503 }
      );
    }

    const order = getOrderByNumber(parsed.data.orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.userId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ error: "This order has already been paid." }, { status: 400 });
    }

    const phone = normalizeKenyanPhone(parsed.data.phoneNumber);

    try {
      const stk = await initiateMpesaStkPush({
        orderNumber: order.orderNumber,
        amountKes: order.totalKes,
        phoneNumber: phone,
      });

      const db = getDb();
      db.prepare(
        `INSERT INTO payments (
          order_id, provider, status, amount_kes, phone_number, merchant_request_id, checkout_request_id
        ) VALUES (?, 'mpesa', 'pending', ?, ?, ?, ?)`
      ).run(order.id, order.totalKes, phone, stk.MerchantRequestID, stk.CheckoutRequestID);

      db.prepare("UPDATE orders SET payment_status = 'pending', updated_at = datetime('now') WHERE id = ?").run(
        order.id
      );

      return NextResponse.json({
        ok: true,
        checkoutRequestId: stk.CheckoutRequestID,
        merchantRequestId: stk.MerchantRequestID,
        customerMessage: stk.CustomerMessage || "Check your phone and enter your M-Pesa PIN to complete payment.",
      });
    } catch (mpesaErr) {
      const msg = mpesaErr instanceof Error ? mpesaErr.message : "M-Pesa request failed";
      if (msg === "MPESA_NOT_CONFIGURED") {
        return NextResponse.json(
          {
            error:
              "M-Pesa Daraja API credentials are not configured on the server. Your order has been saved as Pending Payment and will only be marked Paid after verified provider confirmation.",
            code: "MPESA_NOT_CONFIGURED",
          },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: msg }, { status: 502 });
    }
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to initiate M-Pesa payment" }, { status: 500 });
  }
}
