import { getDb } from "@/lib/db";
import type { Order } from "@/lib/db/types";
import { formatKES } from "@/lib/constants";

export async function sendOrderEmail(params: {
  order: Order;
  subject: string;
  headline: string;
  bodyText: string;
}): Promise<void> {
  const db = getDb();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || "Pishori Prestige <orders@pishori-prestige.example>";

  const itemSummary = params.order.items
    .map((item) => `- ${item.productName} (${item.weightLabel}) x ${item.quantity}: ${formatKES(item.lineTotalKes)}`)
    .join("\n");

  const fullText = [
    params.headline,
    "",
    params.bodyText,
    "",
    `Order Number: ${params.order.orderNumber}`,
    `Order Status: ${params.order.status}`,
    `Payment Status: ${params.order.paymentStatus.toUpperCase()}`,
    `Total: ${formatKES(params.order.totalKes)}`,
    "",
    "Items:",
    itemSummary,
    "",
    `Delivery: ${params.order.county}, ${params.order.town} — ${params.order.estateArea}`,
  ].join("\n");

  let deliveryStatus = "logged_no_provider";

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [params.order.customerEmail],
          subject: params.subject,
          text: fullText,
        }),
      });
      deliveryStatus = res.ok ? "sent" : `failed_${res.status}`;
    } catch {
      deliveryStatus = "failed_network";
    }
  }

  db.prepare(
    `INSERT INTO email_logs (order_id, recipient_email, subject, body_preview, delivery_status)
     VALUES (?, ?, ?, ?, ?)`
  ).run(params.order.id, params.order.customerEmail, params.subject, fullText.slice(0, 600), deliveryStatus);
}
