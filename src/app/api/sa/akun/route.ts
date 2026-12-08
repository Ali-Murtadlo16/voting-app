import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { hashPassword, generatePassword } from "@/lib/password";
import type { Peran } from "@/lib/types";

const ALLOWED_ROLES: Peran[] = ["super_admin", "admin", "pemilih"];

export async function GET() {
  try {
    await requireSession(["super_admin"]);
  } catch (e) {
    return e as Response;
  }
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT id, identitas, nama, peran, asal_kampus, aktif, dibuat_pada
     FROM akun ORDER BY dibuat_pada DESC`
  );
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  let session;
  try {
    session = await requireSession(["super_admin"]);
  } catch (e) {
    return e as Response;
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const { aksi, ...data } = body;
  const db = await getDb();

  if (aksi === "tambah") {
    const identitas = typeof data.identitas === "string" ? data.identitas.trim() : "";
    const nama = typeof data.nama === "string" ? data.nama.trim() : "";
    const peran = ALLOWED_ROLES.includes(data.peran) ? (data.peran as Peran) : "pemilih";
    const asalKampus = typeof data.asal_kampus === "string" ? data.asal_kampus.trim() : "";

    if (!identitas || !nama) {
      return NextResponse.json(
        { error: "Identitas dan nama lengkap wajib diisi" },
        { status: 400 }
      );
    }

    const pass = generatePassword();
    try {
      await db.query(
        `INSERT INTO akun (identitas, nama, peran, password_hash, asal_kampus)
         VALUES ($1, $2, $3, $4, $5)`,
        [identitas, nama, peran, hashPassword(pass), asalKampus || null]
      );
      return NextResponse.json({ ok: true, password: pass, identitas, nama });
    } catch (err: any) {
      if (err?.code === "23505") {
        return NextResponse.json(
          { error: `Identitas "${identitas}" sudah terdaftar` },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: "Gagal menambahkan akun" }, { status: 500 });
    }
  }

  if (aksi === "reset") {
    if (!data.id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    const {
      rows: [target],
    } = await db.query<{ identitas: string; nama: string }>(
      `SELECT identitas, nama FROM akun WHERE id = $1`,
      [data.id]
    );
    if (!target) return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });

    const pass = generatePassword();
    await db.query(`UPDATE akun SET password_hash = $1 WHERE id = $2`, [
      hashPassword(pass),
      data.id,
    ]);
    return NextResponse.json({
      ok: true,
      password: pass,
      identitas: target.identitas,
      nama: target.nama,
    });
  }

  if (aksi === "toggle") {
    if (!data.id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    const {
      rows: [akun],
    } = await db.query<{ peran: string }>(`SELECT peran FROM akun WHERE id = $1`, [data.id]);
    if (!akun) return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    if (akun.peran === "super_admin") {
      return NextResponse.json(
        { error: "Super Admin tidak bisa dinonaktifkan" },
        { status: 400 }
      );
    }
    await db.query(`UPDATE akun SET aktif = NOT aktif WHERE id = $1`, [data.id]);
    return NextResponse.json({ ok: true });
  }

  if (aksi === "hapus") {
    if (!data.id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    if (data.id === session.sub) {
      return NextResponse.json(
        { error: "Tidak dapat menghapus akun sendiri" },
        { status: 400 }
      );
    }
    const {
      rows: [akun],
    } = await db.query<{ peran: string }>(`SELECT peran FROM akun WHERE id = $1`, [data.id]);
    if (!akun) return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    if (akun.peran === "super_admin") {
      return NextResponse.json(
        { error: "Akun Super Admin tidak dapat dihapus" },
        { status: 400 }
      );
    }

    // Cek apakah admin sudah punya pengajuan branding
    const {
      rows: [{ jmlBranding }],
    } = await db.query<{ jmlBranding: string }>(
      `SELECT COUNT(*)::text AS "jmlBranding" FROM branding WHERE admin_id = $1`,
      [data.id]
    );
    if (Number(jmlBranding) > 0) {
      return NextResponse.json(
        { error: "Akun admin ini memiliki pengajuan branding. Gunakan Nonaktifkan saja." },
        { status: 400 }
      );
    }

    await db.query(`DELETE FROM online WHERE akun_id = $1`, [data.id]);
    await db.query(`DELETE FROM suara WHERE pemilih_id = $1`, [data.id]);
    await db.query(`DELETE FROM akun WHERE id = $1`, [data.id]);
    return NextResponse.json({ ok: true });
  }

  if (aksi === "impor") {
    if (!Array.isArray(data.baris)) {
      return NextResponse.json({ error: "Format baris tidak valid" }, { status: 400 });
    }
    const hasil: any[] = [];
    for (const baris of data.baris) {
      const identitas = typeof baris.identitas === "string" ? baris.identitas.trim() : "";
      const nama = typeof baris.nama === "string" ? baris.nama.trim() : "";
      // Blokir pembuatan super_admin lewat CSV massal
      const peran: Peran = baris.peran === "admin" ? "admin" : "pemilih";
      const asalKampus = typeof baris.asal_kampus === "string" ? baris.asal_kampus.trim() : "";

      if (!identitas || !nama) {
        hasil.push({ ...baris, error: "Identitas/nama kosong" });
        continue;
      }

      const pass = generatePassword();
      try {
        const res = await db.query(
          `INSERT INTO akun (identitas, nama, peran, password_hash, asal_kampus)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (identitas) DO NOTHING
           RETURNING id`,
          [identitas, nama, peran, hashPassword(pass), asalKampus || null]
        );
        if (res.rowCount === 0) {
          hasil.push({ identitas, nama, peran, error: "Duplikat (dilewati)" });
        } else {
          hasil.push({ identitas, nama, peran, password: pass });
        }
      } catch {
        hasil.push({ identitas, nama, peran, error: "Gagal simpan" });
      }
    }
    return NextResponse.json({ ok: true, hasil });
  }

  return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
}