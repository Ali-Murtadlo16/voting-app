import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession_();
  if (!session) return NextResponse.json([], { status: 401 });
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT * FROM branding WHERE admin_id=$1 ORDER BY dibuat_pada DESC`,
    [session.sub]
  );
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession_();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { nama, tagline, logo_data, pdf_path } = await req.json();
  if (!nama || nama.length < 3 || nama.length > 60)
    return NextResponse.json({ error: "Nama harus 3–60 karakter" }, { status: 400 });
  const db = await getDb();
  const { rows: [akun] } = await db.query(`SELECT asal_kampus FROM akun WHERE id=$1`, [session.sub]);
  const { rows: [sesi] } = await db.query(`SELECT batas_pengajuan FROM sesi WHERE id='singleton'`);
  const { rows: [{ jumlah }] } = await db.query(
    `SELECT COUNT(*) as jumlah FROM branding WHERE admin_id=$1 AND status != 'ditolak'`,
    [session.sub]
  );
  if (Number(jumlah) >= sesi.batas_pengajuan)
    return NextResponse.json({ error: `Maksimal ${sesi.batas_pengajuan} pengajuan` }, { status: 400 });
  await db.query(
    `INSERT INTO branding (admin_id, nama, tagline, asal_kampus, logo_data, pdf_path)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [session.sub, nama, tagline || null, akun.asal_kampus, logo_data || null, pdf_path || null]
  );
  return NextResponse.json({ ok: true });
}

async function getSession_() {
  const { getSession } = await import("@/lib/auth");
  const s = await getSession();
  return s?.peran === "admin" ? s : null;
}