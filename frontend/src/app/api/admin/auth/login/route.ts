import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getUserById } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, setAdminSessionCookie } from "@/lib/auth/session";
import {
  getLaravelApiUrl,
  laravelServerFetch,
  setLaravelAdminTokenCookie,
} from "@/lib/api/laravel-bridge";
import type { User } from "@/lib/db/types";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    if (getLaravelApiUrl()) {
      const { status, data } = await laravelServerFetch<{
        user?: User;
        token?: string;
        error?: string;
      }>("/api/v1/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (status !== 200 || !data.user || !data.token) {
        return NextResponse.json(
          { error: data.error || "Invalid administrator credentials." },
          { status }
        );
      }
      await setLaravelAdminTokenCookie(data.token);
      return NextResponse.json({ user: data.user });
    }

    const db = getDb();
    const email = parsed.data.email.toLowerCase();
    const row = db
      .prepare("SELECT id, role, password_hash FROM users WHERE lower(email) = ? LIMIT 1")
      .get(email) as { id: number; role: string; password_hash: string | null } | undefined;

    if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (row.role !== "admin") {
      return NextResponse.json(
        { error: "This account does not have administrator privileges." },
        { status: 403 }
      );
    }

    const user = getUserById(row.id)!;
    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    await setAdminSessionCookie(token);

    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-in failed" },
      { status: 500 }
    );
  }
}
