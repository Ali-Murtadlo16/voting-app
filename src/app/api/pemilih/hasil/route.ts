import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getDb();

  const {
    rows: [akun],
  } = await db.query<{ aktif: boolean }>(`SELECT aktif FROM akun WHERE id = $1`, [
    session.sub,
  ]);
  if (!akun || !akun.aktif) {
    return NextResponse.json({ error: "Akun dinonaktifkan" }, { status: 403 });
  }

  const {
    rows: [sesi],
  } = await db.query(`SELECT * FROM sesi WHERE id = 'singleton'`);

  const {
    rows: [{ total }],
  } = await db.query(
    `SELECT COUNT(*) AS total FROM akun WHERE peran = 'pemilih' AND aktif = true`
  );
  const {
    rows: [{ sudah }],
  } = await db.query(`SELECT COUNT(DISTINCT pemilih_id) AS sudah FROM suara`);

  const now = new Date();
  const selesai = sesi.selesai && new Date(sesi.selesai) <= now;
  const tampilkan =
    session.peran === "super_admin" ||
    sesi.tampil_hasil === "realtime" ||
    Boolean(selesai);

  const { rows: kandidatRows } = await db.query(
    `SELECT b.id, b.nama, b.tagline, b.asal_kampus, b.logo_data,
            COUNT(s.id)::int AS suara
     FROM branding b
     LEFT JOIN suara s ON s.branding_id = b.id
     WHERE b.status = 'disetujui'
     GROUP BY b.id, b.nama, b.tagline, b.asal_kampus, b.logo_data
     ORDER BY suara DESC, b.dibuat_pada ASC`
  );

  // Sembunyikan angka suara jika mode setelah_tutup & sesi belum tutup, tapi tetap kirim profil kandidat untuk dicoblos
  const kandidat = kandidatRows.map((k) => ({
    ...k,
    suara: tampilkan ? Number(k.suara) : 0,
  }));

  // Ambil bukti suara pribadi jika role adalah pemilih
  let suaraSaya = null;
  if (session.peran === "pemilih") {
    const {
      rows: [myVote],
    } = await db.query(
      `SELECT s.branding_id, b.nama AS nama_branding, b.asal_kampus,
              s.kode_terima, s.dibuat_pada, s.diubah_pada
       FROM suara s
       JOIN branding b ON b.id = s.branding_id
       WHERE s.pemilih_id = $1`,
      [session.sub]
    );
    suaraSaya = myVote ?? null;
  }

  return NextResponse.json({
    tampilkan,
    total: Number(total),
    sudah: Number(sudah),
    kandidat,
    suaraSaya,
    sesi,
  });
}