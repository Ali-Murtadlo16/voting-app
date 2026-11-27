import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await getDb();
  const { rows: [sesi] } = await db.query(`SELECT * FROM sesi WHERE id='singleton'`);
  const { rows: [{ total }] } = await db.query(
    `SELECT COUNT(*) as total FROM akun WHERE peran='pemilih' AND aktif=true`
  );
  const { rows: [{ sudah }] } = await db.query(
    `SELECT COUNT(DISTINCT pemilih_id) as sudah FROM suara`
  );

  const now = new Date();
  const selesai = sesi.selesai && new Date(sesi.selesai) < now;
  const tampilkan = sesi.tampil_hasil === "realtime" || selesai;

  const { rows: kandidat } = await db.query(
    `SELECT b.id, b.nama, b.tagline, b.asal_kampus, b.logo_data,
            COUNT(s.id) as suara
     FROM branding b
     LEFT JOIN suara s ON s.branding_id = b.id
     WHERE b.status = 'disetujui'
     GROUP BY b.id, b.nama, b.tagline, b.asal_kampus, b.logo_data
     ORDER BY suara DESC`
  );

  return NextResponse.json({
    tampilkan,
    total: Number(total),
    sudah: Number(sudah),
    kandidat: tampilkan ? kandidat : [],
    sesi,
  });
}