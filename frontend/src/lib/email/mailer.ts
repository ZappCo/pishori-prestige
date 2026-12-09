import nodemailer from "nodemailer";
import { getDb } from "@/lib/db";
import type { Order } from "@/lib/db/types";
import { formatKES } from "@/lib/constants";

export const DEFAULT_CONTACT_RECIPIENTS = [
  "pmaina180@gmail.com",
  "dennismugo40@gmail.com",
] as const;

export function getContactRecipients(): string[] {
  const configured = process.env.CONTACT_RECIPIENTS?.trim();
  if (!configured) return [...DEFAULT_CONTACT_RECIPIENTS];
  const parsed = configured
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : [...DEFAULT_CONTACT_RECIPIENTS];
}

async function deliverEmail(params: {
  to: string[];
  replyTo?: string;
  subject: string;
  text: string;
}): Promise<string> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.EMAIL_FROM?.trim() ||
    (smtpUser ? `Pishori Prestige <${smtpUser}>` : "Pishori Prestige <orders@pishori-prestige.example>");

  if (smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: fromEmail,
        to: params.to.join(", "),
        replyTo: params.replyTo,
        subject: params.subject,
        text: params.text,
      });
      return "sent";
    } catch {
      return "failed_smtp";
    }
  }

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
          to: params.to,
          reply_to: params.replyTo,
          subject: params.subject,
          text: params.text,
        }),
      });
      return res.ok ? "sent" : `failed_${res.status}`;
    } catch {
      return "failed_network";
    }
  }

  return "logged_no_provider";
}

export async function sendOrderEmail(params: {
  order: Order;
  subject: string;
  headline: string;
  bodyText: string;
}): Promise<void> {
  const db = getDb();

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

  const deliveryStatus = await deliverEmail({
    to: [params.order.customerEmail],
    subject: params.subject,
    text: fullText,
  });

  db.prepare(
    `INSERT INTO email_logs (order_id, recipient_email, subject, body_preview, delivery_status)
     VALUES (?, ?, ?, ?, ?)`
  ).run(params.order.id, params.order.customerEmail, params.subject, fullText.slice(0, 600), deliveryStatus);
}

export async function sendOrderWhatsAppReceipt(order: Order): Promise<void> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return;

  const phone = order.customerPhone.replace(/\D/g, '').replace(/^0/, '254');
  const itemSummary = order.items
    .map((item) => `${item.productName} (${item.weightLabel}) x ${item.quantity}: ${formatKES(item.lineTotalKes)}`)
    .join(', ')
    .concat(`; Delivery: ${order.county}, ${order.town} — ${order.estateArea}`)
    .slice(0, 900);

  try {
    const version = process.env.WHATSAPP_GRAPH_VERSION?.trim() || 'v27.0';
    const response = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phone,
        type: 'template',
        template: {
          name: process.env.WHATSAPP_ORDER_TEMPLATE?.trim() || 'order_receipt',
          language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || 'en' },
          components: [{
            type: 'body',
            parameters: [
              { type: 'text', text: order.customerName },
              { type: 'text', text: order.orderNumber },
              { type: 'text', text: formatKES(order.totalKes) },
              { type: 'text', text: itemSummary || 'Order items' },
            ],
          }],
        },
      }),
    });
    if (!response.ok) console.error(`WhatsApp order receipt failed with HTTP ${response.status}`);
  } catch (error) {
    console.error('WhatsApp order receipt request failed', error);
  }
}

export async function sendContactInquiryEmail(params: {
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<string> {
  const db = getDb();
  const recipients = getContactRecipients();
  const subject = `Pishori Prestige Contact Inquiry from ${params.name}`;
  const fullText = [
    "New customer contact form submission on Pishori Prestige:",
    "",
    `Name: ${params.name}`,
    `Email: ${params.email}`,
    `Phone: ${params.phone || "Not provided"}`,
    "",
    "Message:",
    params.message,
  ].join("\n");

  const deliveryStatus = await deliverEmail({
    to: recipients,
    replyTo: params.email,
    subject,
    text: fullText,
  });

  db.prepare(
    `INSERT INTO email_logs (order_id, recipient_email, subject, body_preview, delivery_status)
     VALUES (NULL, ?, ?, ?, ?)`
  ).run(recipients.join(", "), subject, fullText.slice(0, 600), deliveryStatus);

  return deliveryStatus;
}
