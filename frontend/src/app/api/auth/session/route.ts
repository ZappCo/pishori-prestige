import { NextResponse } from "next/server";
import { upsertGoogleUser } from "@/lib/db";
import {
  clearAdminSessionCookie,
  clearSessionCookie,
  createSessionToken,
  getAdminUser,
  getCurrentUser,
  setSessionCookie,
} from "@/lib/auth/session";
import { verifyFirebaseGoogleIdToken } from "@/lib/auth/verify-token";
import {
  clearLaravelAdminTokenCookie,
  clearLaravelTokenCookie,
  getLaravelApiUrl,
  getLaravelToken,
  laravelServerFetch,
  setLaravelTokenCookie,
} from "@/lib/api/laravel-bridge";
import type { User } from "@/lib/db/types";

export async function GET() {
  const googleConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  );

  if (getLaravelApiUrl()) {
    const token = await getLaravelToken();
    if (!token) {
      return NextResponse.json({
        user: null,
        devAuthAllowed: false,
        demoBypassEnabled: process.env.AUTH_BYPASS_DEMO === "true",
        googleConfigured,
      });
    }
    const { status, data } = await laravelServerFetch<{
      user: User | null;
      googleConfigured?: boolean;
      demoBypassEnabled?: boolean;
    }>("/api/v1/auth/session");

    return NextResponse.json({
      user: status === 200 ? data.user : null,
      devAuthAllowed: false,
      demoBypassEnabled: data.demoBypassEnabled ?? process.env.AUTH_BYPASS_DEMO === "true",
      googleConfigured: data.googleConfigured ?? googleConfigured,
    });
  }

  const [user, adminUser] = await Promise.all([getCurrentUser(), getAdminUser()]);
  const devAuthAllowed =
    process.env.NODE_ENV !== "production" && process.env.ALLOW_DEV_AUTH === "true";
  const demoBypassEnabled = process.env.AUTH_BYPASS_DEMO === "true";

  return NextResponse.json({
    user,
    adminUser,
    devAuthAllowed,
    demoBypassEnabled,
    googleConfigured,
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { idToken?: string };
    if (!body.idToken || typeof body.idToken !== "string") {
      return NextResponse.json({ error: "Missing Google ID token." }, { status: 400 });
    }

    if (getLaravelApiUrl()) {
      const { status, data } = await laravelServerFetch<{
        user?: User;
        token?: string;
        error?: string;
      }>("/api/v1/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: body.idToken }),
      });

      if (status !== 200 || !data.user || !data.token) {
        return NextResponse.json(
          { error: data.error || "Google authentication failed." },
          { status }
        );
      }
      await setLaravelTokenCookie(data.token);
      return NextResponse.json({ user: data.user });
    }

    const identity = await verifyFirebaseGoogleIdToken(body.idToken);
    const user = upsertGoogleUser(identity);

    const sessionToken = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    await setSessionCookie(sessionToken);

    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Google authentication failed." },
      { status: 401 }
    );
  }
}

export async function DELETE(req: Request) {
  const scope = new URL(req.url).searchParams.get("scope");

  if (getLaravelApiUrl()) {
    try {
      await laravelServerFetch("/api/v1/auth/session", { method: "DELETE" });
    } catch {
      // Ignore upstream errors while clearing cookie
    }
    if (scope === "admin") {
      await clearLaravelAdminTokenCookie();
    } else {
      await clearLaravelTokenCookie();
    }
    return NextResponse.json({ ok: true });
  }

  if (scope === "admin") {
    await clearAdminSessionCookie();
  } else {
    await clearSessionCookie();
  }
  return NextResponse.json({ ok: true });
}
