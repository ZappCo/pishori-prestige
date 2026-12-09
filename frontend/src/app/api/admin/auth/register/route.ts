import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getUserById } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { createSessionToken, setAdminSessionCookie } from "@/lib/auth/session";
import {
  getLaravelApiUrl,
  laravelServerFetch,
  setLaravelAdminTokenCookie,
} from "@/lib/api/laravel-bridge";
import type { User } from "@/lib/db/types";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  inviteCode: z.string().trim().optional().default(""),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    if (getLaravelApiUrl()) {
      const { status, data } = await laravelServerFetch<{
        user?: User;
        token?: string;
        error?: string;
      }>("/api/v1/admin/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if ((status !== 200 && status !== 201) || !data.user || !data.token) {
        return NextResponse.json(
          { error: data.error || "Unable to register administrator." },
          { status }
        );
      }
      await setLaravelAdminTokenCookie(data.token);
      return NextResponse.json({ user: data.user }, { status: 201 });
    }

    const db = getDb();
    const configuredKey = process.env.ADMIN_REGISTRATION_KEY?.trim();
    const adminCountRow = db
      .prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'")
      .get() as { c: number };

    // Require invite key if configured, OR in production once an initial admin already exists
    if (configuredKey) {
      const provided = Buffer.from(parsed.data.inviteCode);
      const expected = Buffer.from(configuredKey);
      if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
        return NextResponse.json(
          { error: "Invalid administrator invite key." },
          { status: 403 }
        );
      }
    } else if (adminCountRow.c > 0) {
      return NextResponse.json(
        { error: "Admin registration is closed. Set ADMIN_REGISTRATION_KEY to invite additional admins." },
        { status: 403 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = db
      .prepare("SELECT id FROM users WHERE lower(email) = ? LIMIT 1")
      .get(email) as { id: number } | undefined;

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(parsed.data.password);

    const hasLegacyUid = (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).some((column) => column.name === "google_uid");
    const res = hasLegacyUid
      ? db.prepare("INSERT INTO users (google_uid, email, name, password_hash, role) VALUES (?, ?, ?, ?, 'admin')").run(crypto.randomUUID(), email, parsed.data.name, passwordHash)
      : db.prepare("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'admin')").run(email, parsed.data.name, passwordHash);

    const user = getUserById(Number(res.lastInsertRowid))!;
    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    await setAdminSessionCookie(token);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
