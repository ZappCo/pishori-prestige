import { NextResponse } from "next/server";
import { getDb, upsertGoogleUser } from "@/lib/db";
import {
  createSessionToken,
  setAdminSessionCookie,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  getLaravelApiUrl,
  laravelServerFetch,
  setLaravelAdminTokenCookie,
  setLaravelTokenCookie,
} from "@/lib/api/laravel-bridge";
import type { User } from "@/lib/db/types";

export async function POST(req: Request) {
  if (process.env.AUTH_BYPASS_DEMO !== "true") {
    return NextResponse.json(
      { error: "Demo preview bypass is disabled." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { role?: "customer" | "admin" };

    if (getLaravelApiUrl()) {
      const { status, data } = await laravelServerFetch<{
        user?: User;
        token?: string;
        error?: string;
      }>("/api/v1/auth/demo-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: body.role === "admin" ? "admin" : "customer" }),
      });
      if (status !== 200 || !data.user || !data.token) {
        return NextResponse.json({ error: data.error || "Preview auth failed" }, { status });
      }
      if (body.role === "admin") {
        await setLaravelAdminTokenCookie(data.token);
      } else {
        await setLaravelTokenCookie(data.token);
      }
      return NextResponse.json({ user: data.user });
    }

    const role = body.role === "admin" ? "admin" : "customer";
    const email =
      role === "admin"
        ? "demo-admin@pishori-prestige.local"
        : "demo-customer@pishori-prestige.local";
    const name = role === "admin" ? "Pishori Prestige Admin" : "Wanjiku Kamau";
    const googleUid = role === "admin" ? "demo-preview-admin-uid" : "demo-preview-customer-uid";

    const user = upsertGoogleUser({
      googleUid,
      email,
      name,
      avatarUrl: null,
    });

    if (user.role !== role) {
      getDb().prepare("UPDATE users SET role = ? WHERE id = ?").run(role, user.id);
      user.role = role;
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
      { error: err instanceof Error ? err.message : "Unable to start preview session" },
      { status: 500 }
    );
  }
}
