import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const LARAVEL_TOKEN_COOKIE = "pishori_laravel_token";
export const LARAVEL_ADMIN_TOKEN_COOKIE = "pishori_admin_laravel_token";

export function getLaravelApiUrl(): string | null {
  const url = process.env.LARAVEL_API_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export async function getLaravelToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(LARAVEL_TOKEN_COOKIE)?.value;
}

export async function getLaravelAdminToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(LARAVEL_ADMIN_TOKEN_COOKIE)?.value ?? store.get(LARAVEL_TOKEN_COOKIE)?.value;
}

export async function setLaravelTokenCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(LARAVEL_TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function setLaravelAdminTokenCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(LARAVEL_ADMIN_TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearLaravelTokenCookie(): Promise<void> {
  const store = await cookies();
  store.delete(LARAVEL_TOKEN_COOKIE);
}

export async function clearLaravelAdminTokenCookie(): Promise<void> {
  const store = await cookies();
  store.delete(LARAVEL_ADMIN_TOKEN_COOKIE);
}

export async function laravelServerFetch<T>(
  laravelPath: string,
  init: RequestInit = {}
): Promise<{ status: number; data: T }> {
  const baseUrl = getLaravelApiUrl();
  if (!baseUrl) {
    throw new Error("LARAVEL_API_URL is not configured.");
  }

  const isAdminPath = laravelPath.startsWith("/api/v1/admin");
  const token = isAdminPath ? await getLaravelAdminToken() : await getLaravelToken();
  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${baseUrl}${laravelPath}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as T;
  return { status: res.status, data };
}

export async function proxyToLaravelIfConfigured(
  req: Request,
  laravelPath: string
): Promise<NextResponse | null> {
  const baseUrl = getLaravelApiUrl();
  if (!baseUrl) return null;

  const isAdminPath = laravelPath.startsWith("/api/v1/admin");
  const token = isAdminPath ? await getLaravelAdminToken() : await getLaravelToken();
  const headers = new Headers();
  headers.set("Accept", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const contentType = req.headers.get("content-type");
  let body: BodyInit | undefined;

  if (req.method !== "GET" && req.method !== "HEAD") {
    if (contentType?.includes("multipart/form-data")) {
      body = await req.formData();
    } else {
      if (contentType) headers.set("Content-Type", contentType);
      body = await req.text();
    }
  }

  const reqUrl = new URL(req.url);
  const targetUrl = `${baseUrl}${laravelPath}${reqUrl.search}`;

  const upstream = await fetch(targetUrl, {
    method: req.method,
    headers,
    body,
    cache: "no-store",
  });

  const json = await upstream.json().catch(() => ({}));
  return NextResponse.json(json, { status: upstream.status });
}
