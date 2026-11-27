import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try { await requireSession(["super_admin"]); } catch (e) { return e as Response; }
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT a.identitas, a.nama, b.nama as pilihan, s.kode_terima,
            s.dibuat_pada, s.diubah_pada
     FROM suara s
     JOIN akun a ON a.id=s.pemilih_id
     JOIN branding b ON b.id=s.branding_id
     ORDER BY s.dibuat_pada`
  );
  const header = "identitas,nama,pilihan,kode_terima,waktu_pilih,waktu_ubah\n";
  const csv = header + rows.map((r: any) =>
    `"${r.identitas}","${r.nama}","${r.pilihan}","${r.kode_terima}","${r.dibuat_pada}","${r.diubah_pada ?? ""}"`
  ).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="rekap-voting.csv"`,
    },
  });
}