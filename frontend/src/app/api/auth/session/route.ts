import { NextResponse } from "next/server";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { getDb, getUserById } from "@/lib/db";
import { clearAdminSessionCookie, clearSessionCookie, createSessionToken, getAdminUser, getCurrentUser, setSessionCookie } from "@/lib/auth/session";
import { clearLaravelAdminTokenCookie, clearLaravelTokenCookie, getLaravelAdminToken, getLaravelApiUrl, getLaravelToken, laravelServerFetch, setLaravelTokenCookie } from "@/lib/api/laravel-bridge";
import type { User } from "@/lib/db/types";

export async function GET() {
  if (getLaravelApiUrl()) {
    const customerToken = await getLaravelToken();
    const adminToken = await getLaravelAdminToken();
    const token = adminToken || customerToken;
    if (!token) return NextResponse.json({ user: null, adminUser: null });
    const { status, data } = await laravelServerFetch<{ user: User | null }>("/api/v1/auth/session", {
      headers: { Authorization: "Bearer " + token },
    });
    const sessionUser = status === 200 ? data.user : null;
    return NextResponse.json({ user: sessionUser?.role === "admin" ? null : sessionUser, adminUser: sessionUser?.role === "admin" ? sessionUser : null });
  }
  const [user, adminUser] = await Promise.all([getCurrentUser(), getAdminUser()]);
  return NextResponse.json({ user, adminUser });
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as { mode?: "login" | "register"; name?: string; email?: string; password?: string };
    if (!body.email || !body.password || !["login", "register"].includes(body.mode ?? "")) return NextResponse.json({ error: "Enter an email, password, and valid action." }, { status: 422 });
    const path = body.mode === "register" ? "/api/v1/auth/register" : "/api/v1/auth/login";
    if (getLaravelApiUrl()) {
      const { status, data } = await laravelServerFetch<{ user?: User; token?: string; error?: string }>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!data.user || !data.token) return NextResponse.json({ error: data.error || "Authentication failed." }, { status });
      await setLaravelTokenCookie(data.token);
      return NextResponse.json({ user: data.user }, { status });
    }

    const db = getDb();
    const email = body.email.trim().toLowerCase();
    const row = db.prepare("SELECT id, password_hash FROM users WHERE lower(email) = ? LIMIT 1").get(email) as { id: number; password_hash: string | null } | undefined;
    let id = row?.id;
    if (body.mode === "register") {
      if (row) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
      if (!body.name?.trim() || body.password.length < 8) return NextResponse.json({ error: "Enter your name and a password of at least 8 characters." }, { status: 422 });
      const salt = randomBytes(16).toString("hex");
      const hash = `${salt}:${scryptSync(body.password, salt, 64).toString("hex")}`;
      const hasLegacyUid = (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).some((column) => column.name === "google_uid");
      const inserted = hasLegacyUid
        ? db.prepare("INSERT INTO users (google_uid, email, name, password_hash, role) VALUES (?, ?, ?, ?, 'customer')").run(randomUUID(), email, body.name.trim(), hash)
        : db.prepare("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'customer')").run(email, body.name.trim(), hash);
      id = Number(inserted.lastInsertRowid);
    } else {
      const [salt, digest] = (row?.password_hash ?? "").split(":");
      const actual = salt && digest ? scryptSync(body.password, salt, 64) : Buffer.alloc(64);
      const expected = salt && digest ? Buffer.from(digest, "hex") : Buffer.alloc(64);
      if (!row || !salt || expected.length !== actual.length || !timingSafeEqual(actual, expected)) return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const user = getUserById(id!);
    if (!user) return NextResponse.json({ error: "Unable to load account." }, { status: 500 });
    await setSessionCookie(await createSessionToken({ userId: user.id, email: user.email, role: user.role }));
    return NextResponse.json({ user }, { status: body.mode === "register" ? 201 : 200 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Authentication failed." }, { status: 401 }); }
}

export async function DELETE(req: Request) {
  const scope = new URL(req.url).searchParams.get("scope");
  if (getLaravelApiUrl()) {
    try {
      const token = scope === "admin" ? await getLaravelAdminToken() : await getLaravelToken();
      await laravelServerFetch("/api/v1/auth/session", { method: "DELETE", headers: token ? { Authorization: "Bearer " + token } : {} });
    } catch { /* Clear local cookie even if API is unavailable. */ }
    if (scope === "admin") await clearLaravelAdminTokenCookie(); else await clearLaravelTokenCookie();
  } else if (scope === "admin") await clearAdminSessionCookie(); else await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
