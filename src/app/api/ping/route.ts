import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const db = await getDb();
  await db.query(
    `INSERT INTO online (akun_id, aktifitas, terakhir_ping)
     VALUES ($1, $2, now())
     ON CONFLICT (akun_id) DO UPDATE SET aktifitas=$2, terakhir_ping=now()`,
    [session.sub, session.peran]
  );
  const { rows: [sesi] } = await db.query(`SELECT * FROM sesi WHERE id='singleton'`);
  const now = new Date();
  const aktif = sesi.aktif && sesi.mulai && new Date(sesi.mulai) <= now &&
    (!sesi.selesai || new Date(sesi.selesai) > now);
  return NextResponse.json({ ok: true, waktuServer: now.toISOString(), sesiAktif: !!aktif });
}