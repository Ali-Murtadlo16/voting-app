import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";
import type { Peran } from "@/lib/types";

const attempts = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: NextRequest) {
  let body: { identitas?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const identitas =
    typeof body.identitas === "string" ? body.identitas.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!identitas || !password) {
    return NextResponse.json(
      { error: "Identitas dan password wajib diisi" },
      { status: 400 }
    );
  }

  const key = identitas.toLowerCase();
  const now = Date.now();
  const record = attempts.get(key);
  if (record && record.resetAt > now && record.count >= 8) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan gagal. Coba lagi dalam 1 menit." },
      { status: 429 }
    );
  }

  const db = await getDb();
  const result = await db.query(
    `SELECT id, identitas, nama, peran, password_hash, aktif
     FROM akun WHERE LOWER(identitas) = LOWER($1) LIMIT 1`,
    [identitas]
  );

  const akun = result.rows[0];

  if (!akun || !verifyPassword(password, akun.password_hash) || !akun.aktif) {
    const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
    attempts.set(key, { count: nextCount, resetAt: now + 60_000 });
    return NextResponse.json(
      { error: "Identitas atau password salah, atau akun tidak aktif" },
      { status: 401 }
    );
  }

  attempts.delete(key);

  await createSession({
    sub: akun.id,
    identitas: akun.identitas,
    nama: akun.nama,
    peran: akun.peran as Peran,
  });

  return NextResponse.json({ peran: akun.peran });
}