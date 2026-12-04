import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getUserById } from "@/lib/db";
import type { User } from "@/lib/db/types";

export const SESSION_COOKIE_NAME = "pishori_session";
export const ADMIN_SESSION_COOKIE_NAME = "pishori_admin_session";

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set to at least 32 characters in production.");
    }
    return new TextEncoder().encode("pishori_dev_fallback_secret_key_not_for_production_use_only");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: number;
  email: string;
  role: "customer" | "admin";
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId !== "number" || typeof payload.email !== "string") {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      role: payload.role === "admin" ? "admin" : "customer",
    };
  } catch {
    return null;
  }
}

export async function getSessionCookie(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value;
}

export async function getAdminSessionCookie(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(ADMIN_SESSION_COOKIE_NAME)?.value;
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function setAdminSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_SESSION_COOKIE_NAME);
}

export async function getAdminUser(): Promise<User | null> {
  const adminToken = await getAdminSessionCookie();
  if (adminToken) {
    const payload = await verifySessionToken(adminToken);
    if (payload) {
      const user = getUserById(payload.userId);
      if (user && user.role === "admin") {
        return user;
      }
    }
  }

  // Fallback for legacy single-cookie admin sessions
  const customerToken = await getSessionCookie();
  if (customerToken) {
    const payload = await verifySessionToken(customerToken);
    if (payload) {
      const user = getUserById(payload.userId);
      if (user && user.role === "admin") {
        return user;
      }
    }
  }

  return null;
}

export async function getCurrentUser(): Promise<User | null> {
  const token = await getSessionCookie();
  if (token) {
    const payload = await verifySessionToken(token);
    if (payload) {
      const user = getUserById(payload.userId);
      if (user) return user;
    }
  }
  return getAdminUser();
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const admin = await getAdminUser();
  if (admin) {
    return admin;
  }
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  throw new AuthError("Administrator privileges required", 403);
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
