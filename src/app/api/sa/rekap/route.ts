import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/auth";

function safeCsvCell(val: unknown): string {
  const str = String(val ?? "").replace(/"/g, '""');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized}"`;
}

export async function GET() {
  try {
    await requireSession(["super_admin"]);
  } catch (e) {
    return e as Response;
  }
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT a.identitas, a.nama, b.nama AS pilihan, s.kode_terima,
            s.dibuat_pada, s.diubah_pada
     FROM suara s
     JOIN akun a ON a.id = s.pemilih_id
     JOIN branding b ON b.id = s.branding_id
     ORDER BY s.dibuat_pada ASC`
  );
  const header = "identitas,nama,pilihan,kode_terima,waktu_pilih,waktu_ubah\n";
  const csv =
    header +
    rows
      .map((r: any) =>
        [
          safeCsvCell(r.identitas),
          safeCsvCell(r.nama),
          safeCsvCell(r.pilihan),
          safeCsvCell(r.kode_terima),
          safeCsvCell(r.dibuat_pada),
          safeCsvCell(r.diubah_pada ?? ""),
        ].join(",")
      )
      .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rekap-voting.csv"`,
    },
  });
}