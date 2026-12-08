import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });

  const db = await getDb();

  const {
    rows: [akun],
  } = await db.query<{ aktif: boolean }>(`SELECT aktif FROM akun WHERE id = $1`, [
    session.sub,
  ]);
  if (!akun || !akun.aktif) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  await db.query(
    `INSERT INTO online (akun_id, aktifitas, terakhir_ping)
     VALUES ($1, $2, now())
     ON CONFLICT (akun_id) DO UPDATE SET aktifitas = $2, terakhir_ping = now()`,
    [session.sub, session.peran]
  );

  const {
    rows: [sesi],
  } = await db.query<{ mulai: string | null; selesai: string | null }>(
    `SELECT mulai, selesai FROM sesi WHERE id = 'singleton'`
  );

  const now = new Date();
  const aktif =
    Boolean(sesi?.mulai) &&
    new Date(sesi.mulai!) <= now &&
    (!sesi.selesai || new Date(sesi.selesai) > now);

  return NextResponse.json({
    ok: true,
    waktuServer: now.toISOString(),
    sesiAktif: aktif,
  });
}