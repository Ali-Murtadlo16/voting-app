import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { hashPassword, generatePassword } from "@/lib/password";

export async function GET() {
  try { await requireSession(["super_admin"]); } catch (e) { return e as Response; }
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT id, identitas, nama, peran, asal_kampus, aktif, dibuat_pada
     FROM akun ORDER BY dibuat_pada DESC`
  );
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  try { await requireSession(["super_admin"]); } catch (e) { return e as Response; }
  const { aksi, ...data } = await req.json();
  const db = await getDb();

  if (aksi === "tambah") {
    const pass = generatePassword();
    await db.query(
      `INSERT INTO akun (identitas, nama, peran, password_hash, asal_kampus)
       VALUES ($1,$2,$3,$4,$5)`,
      [data.identitas, data.nama, data.peran, hashPassword(pass), data.asal_kampus || null]
    );
    return NextResponse.json({ ok: true, password: pass });
  }

  if (aksi === "reset") {
    const pass = generatePassword();
    await db.query(`UPDATE akun SET password_hash=$1 WHERE id=$2`, [hashPassword(pass), data.id]);
    return NextResponse.json({ ok: true, password: pass });
  }

  if (aksi === "toggle") {
    const { rows: [akun] } = await db.query(`SELECT * FROM akun WHERE id=$1`, [data.id]);
    if (akun.peran === "super_admin") return NextResponse.json({ error: "Super Admin tidak bisa dinonaktifkan" }, { status: 400 });
    await db.query(`UPDATE akun SET aktif=NOT aktif WHERE id=$1`, [data.id]);
    return NextResponse.json({ ok: true });
  }

  if (aksi === "impor") {
    const hasil: any[] = [];
    for (const baris of data.baris) {
      const pass = generatePassword();
      try {
        await db.query(
          `INSERT INTO akun (identitas, nama, peran, password_hash, asal_kampus)
           VALUES ($1,$2,$3,$4,$5) ON CONFLICT (identitas) DO NOTHING`,
          [baris.identitas, baris.nama, baris.peran, hashPassword(pass), baris.asal_kampus || null]
        );
        hasil.push({ ...baris, password: pass });
      } catch { hasil.push({ ...baris, error: "gagal" }); }
    }
    return NextResponse.json({ ok: true, hasil });
  }

  return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
}