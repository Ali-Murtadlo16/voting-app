import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try { await requireSession(["super_admin"]); } catch (e) { return e as Response; }
  const db = await getDb();
  const { rows: [sesi] } = await db.query(`SELECT * FROM sesi WHERE id='singleton'`);
  return NextResponse.json(sesi);
}

export async function POST(req: NextRequest) {
  try { await requireSession(["super_admin"]); } catch (e) { return e as Response; }
  const { jumlah_suara, boleh_ubah, tampil_hasil, batas_pengajuan, mulai, selesai } = await req.json();
  const db = await getDb();
  await db.query(
    `UPDATE sesi SET jumlah_suara=$1, boleh_ubah=$2, tampil_hasil=$3,
     batas_pengajuan=$4, mulai=$5, selesai=$6 WHERE id='singleton'`,
    [jumlah_suara, boleh_ubah, tampil_hasil, batas_pengajuan, mulai || null, selesai || null]
  );
  return NextResponse.json({ ok: true });
}