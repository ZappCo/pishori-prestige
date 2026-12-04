import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth/session";
import { getDb, getUserAddresses } from "@/lib/db";
import { addressSchema } from "@/lib/validation";

import { proxyToLaravelIfConfigured } from "@/lib/api/laravel-bridge";

export async function GET(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/account/addresses");
  if (proxied) return proxied;
  try {
    const user = await requireUser();
    const addresses = getUserAddresses(user.id);
    return NextResponse.json({ addresses });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load addresses" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const proxied = await proxyToLaravelIfConfigured(req, "/api/v1/account/addresses");
  if (proxied) return proxied;
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid address" }, { status: 400 });
    }

    const db = getDb();
    if (parsed.data.isDefault) {
      db.prepare("UPDATE saved_addresses SET is_default = 0 WHERE user_id = ?").run(user.id);
    }

    db.prepare(
      `INSERT INTO saved_addresses (user_id, label, county, town, estate_area, instructions, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      user.id,
      parsed.data.label,
      parsed.data.county,
      parsed.data.town,
      parsed.data.estateArea,
      parsed.data.instructions || null,
      parsed.data.isDefault ? 1 : 0
    );

    return NextResponse.json({ addresses: getUserAddresses(user.id) }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save address" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid address id" }, { status: 400 });
  }
  const proxied = await proxyToLaravelIfConfigured(req, `/api/v1/account/addresses/${id}`);
  if (proxied) return proxied;
  try {
    const user = await requireUser();
    const db = getDb();
    db.prepare("DELETE FROM saved_addresses WHERE id = ? AND user_id = ?").run(id, user.id);
    return NextResponse.json({ addresses: getUserAddresses(user.id) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete address" }, { status: 500 });
  }
}
