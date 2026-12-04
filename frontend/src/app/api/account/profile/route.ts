import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireUser } from "@/lib/auth/session";
import { getDb, getUserById } from "@/lib/db";
import { kenyanPhoneRegex, normalizeKenyanPhone } from "@/lib/validation";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((val) => val === "" || kenyanPhoneRegex.test(val.replace(/[\s\-()]/g, "")), {
      message: "Enter a valid Kenyan phone number",
    }),
});

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/auth/session");
  if (proxied) return proxied;
  try {
    const user = await requireUser();
    return NextResponse.json({ user });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/account/profile");
  if (proxied) return proxied;
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const phone = parsed.data.phone ? normalizeKenyanPhone(parsed.data.phone) : null;
    const db = getDb();
    db.prepare("UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?").run(
      parsed.data.name,
      phone,
      user.id
    );

    return NextResponse.json({ user: getUserById(user.id) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
