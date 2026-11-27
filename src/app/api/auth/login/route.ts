import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";
import type { Peran } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { identitas, password } = await req.json();

  if (!identitas || !password) {
    return NextResponse.json(
      { error: "Identitas dan password wajib diisi" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const result = await db.query(
    `SELECT id, identitas, nama, peran, password_hash, aktif
     FROM akun WHERE identitas = $1`,
    [identitas]
  );

  const akun = result.rows[0];

  if (!akun || !verifyPassword(password, akun.password_hash)) {
    return NextResponse.json(
      { error: "Identitas atau password salah" },
      { status: 401 }
    );
  }

  if (!akun.aktif) {
    return NextResponse.json(
      { error: "Akun dinonaktifkan. Hubungi Super Admin." },
      { status: 403 }
    );
  }

  await createSession({
    sub: akun.id,
    identitas: akun.identitas,
    nama: akun.nama,
    peran: akun.peran as Peran,
  });

  return NextResponse.json({ peran: akun.peran });
}