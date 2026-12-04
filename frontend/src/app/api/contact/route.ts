import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { contactSchema } from "@/lib/validation";
import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function POST(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/contact");
  if (proxied) return proxied;
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid submission" }, { status: 400 });
    }

    const db = getDb();
    db.prepare(
      "INSERT INTO contact_inquiries (name, email, phone, message) VALUES (?, ?, ?, ?)"
    ).run(parsed.data.name, parsed.data.email.toLowerCase(), parsed.data.phone || "", parsed.data.message);

    return NextResponse.json({ ok: true, message: "Your inquiry has been received. Our team will respond shortly." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit inquiry" },
      { status: 500 }
    );
  }
}
