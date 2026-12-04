import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { newsletterSchema } from "@/lib/validation";
import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function POST(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/newsletter");
  if (proxied) return proxied;
  try {
    const body = await req.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid email" }, { status: 400 });
    }

    const db = getDb();
    const email = parsed.data.email.toLowerCase();
    db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)").run(email);
    return NextResponse.json({ ok: true, message: "Thank you for subscribing to Pishori Prestige updates." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Subscription failed" },
      { status: 500 }
    );
  }
}
