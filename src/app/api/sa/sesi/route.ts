import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { KANDIDAT_MIN } from "@/lib/config";

export async function GET() {
  try {
    await requireSession(["super_admin"]);
  } catch (e) {
    return e as Response;
  }
  const db = await getDb();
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
  const { rows: online } = await db.query(
    `SELECT o.akun_id, a.nama, a.peran, o.aktifitas, o.terakhir_ping
     FROM online o JOIN akun a ON a.id = o.akun_id
     WHERE o.terakhir_ping > now() - interval '90 seconds'`
  );
  const { rows: kandidat } = await db.query(
    `SELECT b.id, b.nama, b.asal_kampus, COUNT(s.id) AS suara
     FROM branding b LEFT JOIN suara s ON s.branding_id = b.id
     WHERE b.status = 'disetujui'
     GROUP BY b.id, b.nama, b.asal_kampus ORDER BY suara DESC`
  );
  return NextResponse.json({
    sesi,
    total: Number(total),
    sudah: Number(sudah),
    online,
    kandidat,
  });
}

export async function POST(req: NextRequest) {
  try {
    await requireSession(["super_admin"]);
  } catch (e) {
    return e as Response;
  }
  const { aksi, menit } = await req.json();
  const db = await getDb();
  const now = new Date();

  if (aksi === "mulai") {
    const {
      rows: [{ jml }],
    } = await db.query<{ jml: string }>(
      `SELECT COUNT(*)::text AS jml FROM branding WHERE status = 'disetujui'`
    );
    if (Number(jml) < KANDIDAT_MIN) {
      return NextResponse.json(
        {
          error: `Minimal ${KANDIDAT_MIN} kandidat harus disetujui sebelum voting dimulai (saat ini: ${jml}).`,
        },
        { status: 400 }
      );
    }

    const {
      rows: [sesi],
    } = await db.query(`SELECT * FROM sesi WHERE id = 'singleton'`);
    const selesai =
      sesi.selesai && new Date(sesi.selesai) > now
        ? new Date(sesi.selesai)
        : new Date(now.getTime() + 60 * 60 * 1000);
    await db.query(
      `UPDATE sesi SET mulai = $1, selesai = $2, terkunci = true WHERE id = 'singleton'`,
      [now.toISOString(), selesai.toISOString()]
    );
  } else if (aksi === "tutup") {
    await db.query(`UPDATE sesi SET selesai = $1, terkunci = false WHERE id = 'singleton'`, [
      now.toISOString(),
    ]);
  } else if (aksi === "perpanjang" && Number(menit) > 0) {
    await db.query(
      `UPDATE sesi
       SET selesai = COALESCE(selesai, now()) + ($1 || ' minutes')::interval
       WHERE id = 'singleton'`,
      [Number(menit)]
    );
  }
  return NextResponse.json({ ok: true });
}