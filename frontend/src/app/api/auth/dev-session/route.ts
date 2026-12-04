import { NextResponse } from "next/server";
import { upsertGoogleUser, getDb } from "@/lib/db";
import {
  createSessionToken,
  setAdminSessionCookie,
  setSessionCookie,
} from "@/lib/auth/session";

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEV_AUTH !== "true") {
    return NextResponse.json(
      { error: "Development sandbox sign-in is disabled outside local development." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as { role?: "customer" | "admin"; email?: string; name?: string };
    const role = body.role === "admin" ? "admin" : "customer";
    const email =
      body.email?.trim().toLowerCase() ||
      (role === "admin" ? "admin@pishori-dev.local" : "customer@pishori-dev.local");
    const name =
      body.name?.trim() || (role === "admin" ? "Pishori Prestige Admin" : "Wanjiku Kamau");
    const googleUid = role === "admin" ? "dev-google-admin-uid" : "dev-google-customer-uid";

    const user = upsertGoogleUser({
      googleUid,
      email,
      name,
      avatarUrl: null,
    });

    if (role === "admin" && user.role !== "admin") {
      getDb().prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
      user.role = "admin";
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    if (role === "admin") {
      await setAdminSessionCookie(token);
    } else {
      await setSessionCookie(token);
    }

    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Dev session error" },
      { status: 500 }
    );
  }
}
