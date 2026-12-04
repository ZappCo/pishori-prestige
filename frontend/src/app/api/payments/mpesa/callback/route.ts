import { NextResponse } from "next/server";
import { getDb, getOrderByNumber } from "@/lib/db";
import { sendOrderEmail } from "@/lib/email/mailer";

interface CallbackMetadataItem {
  Name: string;
  Value?: string | number;
}

interface DarajaCallbackPayload {
  Body?: {
    stkCallback?: {
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: {
        Item?: CallbackMetadataItem[];
      };
    };
  };
}

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function POST(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/payments/mpesa/callback");
  if (proxied) return proxied;
  try {
    const webhookSecret = process.env.MPESA_WEBHOOK_SECRET?.trim();
    if (webhookSecret) {
      const { searchParams } = new URL(req.url);
      if (searchParams.get("token") !== webhookSecret) {
        return NextResponse.json({ error: "Invalid callback signature token" }, { status: 403 });
      }
    }

    const payload = (await req.json()) as DarajaCallbackPayload;
    const cb = payload.Body?.stkCallback;
    if (!cb || !cb.CheckoutRequestID) {
      return NextResponse.json({ error: "Malformed Daraja callback payload" }, { status: 400 });
    }

    const db = getDb();
    const payment = db
      .prepare("SELECT * FROM payments WHERE checkout_request_id = ? LIMIT 1")
      .get(cb.CheckoutRequestID) as
      | {
          id: number;
          order_id: number;
          status: string;
          amount_kes: number;
        }
      | undefined;

    if (!payment) {
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Callback acknowledged (unknown reference)" });
    }

    // Idempotent handling: do not re-process already completed payment
    if (payment.status === "completed") {
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Already processed" });
    }

    const resultCode = Number(cb.ResultCode ?? -1);
    const resultDesc = cb.ResultDesc || "";
    const metadata = cb.CallbackMetadata?.Item ?? [];
    const receipt = metadata.find((m) => m.Name === "MpesaReceiptNumber")?.Value;
    const paidAmount = Number(metadata.find((m) => m.Name === "Amount")?.Value ?? 0);

    const isVerifiedSuccess = resultCode === 0 && Boolean(receipt) && paidAmount >= payment.amount_kes;

    db.exec("BEGIN IMMEDIATE");
    try {
      if (isVerifiedSuccess) {
        db.prepare(
          `UPDATE payments
           SET status = 'completed', mpesa_receipt_number = ?, result_code = ?, result_description = ?,
               raw_callback_json = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(String(receipt), resultCode, resultDesc, JSON.stringify(payload), payment.id);

        db.prepare(
          `UPDATE orders
           SET status = 'Paid', payment_status = 'paid', updated_at = datetime('now')
           WHERE id = ?`
        ).run(payment.order_id);

        const items = db
          .prepare("SELECT variation_id, quantity FROM order_items WHERE order_id = ?")
          .all(payment.order_id) as unknown as { variation_id: number; quantity: number }[];

        const decStmt = db.prepare(
          `UPDATE product_variations
           SET stock_quantity = MAX(0, stock_quantity - ?),
               is_available = CASE WHEN MAX(0, stock_quantity - ?) > 0 THEN is_available ELSE 0 END,
               updated_at = datetime('now')
           WHERE id = ?`
        );
        for (const item of items) {
          decStmt.run(item.quantity, item.quantity, item.variation_id);
        }
      } else {
        db.prepare(
          `UPDATE payments
           SET status = 'failed', result_code = ?, result_description = ?,
               raw_callback_json = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(resultCode, resultDesc, JSON.stringify(payload), payment.id);

        db.prepare(
          `UPDATE orders
           SET payment_status = 'failed', updated_at = datetime('now')
           WHERE id = ? AND payment_status != 'paid'`
        ).run(payment.order_id);
      }
      db.exec("COMMIT");
    } catch (txErr) {
      db.exec("ROLLBACK");
      throw txErr;
    }

    if (isVerifiedSuccess) {
      const orderRow = db
        .prepare("SELECT order_number FROM orders WHERE id = ?")
        .get(payment.order_id) as { order_number: string } | undefined;
      if (orderRow) {
        const order = getOrderByNumber(orderRow.order_number);
        if (order) {
          await sendOrderEmail({
            order,
            subject: `Pishori Prestige — Payment Confirmed (${order.orderNumber})`,
            headline: `Payment received for Order ${order.orderNumber}.`,
            bodyText: `Your M-Pesa payment (${String(receipt)}) has been verified. Our Kirinyaga & Nairobi dispatch team is now preparing your order.`,
          });
        }
      }
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch {
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Callback processing error" }, { status: 500 });
  }
}
