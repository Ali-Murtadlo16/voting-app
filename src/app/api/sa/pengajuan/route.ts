import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try { await requireSession(["super_admin"]); } catch (e) { return e as Response; }
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT b.*, a.nama as nama_admin, a.asal_kampus
     FROM branding b JOIN akun a ON a.id=b.admin_id
     ORDER BY b.dibuat_pada DESC`
  );
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  try { await requireSession(["super_admin"]); } catch (e) { return e as Response; }
  const { aksi, id, catatan } = await req.json();
  const db = await getDb();

  if (aksi === "setujui") {
    await db.query(`UPDATE branding SET status='disetujui', catatan_kurasi=null WHERE id=$1`, [id]);
  } else if (aksi === "tolak") {
    if (!catatan) return NextResponse.json({ error: "Catatan wajib diisi" }, { status: 400 });
    await db.query(`UPDATE branding SET status='ditolak', catatan_kurasi=$1 WHERE id=$2`, [catatan, id]);
  } else if (aksi === "batal") {
    await db.query(`UPDATE branding SET status='menunggu', catatan_kurasi=null WHERE id=$1`, [id]);
  }
  return NextResponse.json({ ok: true });
}