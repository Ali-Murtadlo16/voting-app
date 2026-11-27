import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { randomBytes } from "crypto";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.peran !== "pemilih")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { branding_id } = await req.json();
  const db = await getDb();

  const { rows: [sesi] } = await db.query(`SELECT * FROM sesi WHERE id='singleton'`);
  const now = new Date();
  const aktif = sesi.mulai && new Date(sesi.mulai) <= now &&
    (!sesi.selesai || new Date(sesi.selesai) > now);
  if (!aktif) return NextResponse.json({ error: "Voting belum/sudah berakhir" }, { status: 400 });

  const { rows: [sudahVote] } = await db.query(
    `SELECT id FROM suara WHERE pemilih_id=$1`, [session.sub]
  );
  if (sudahVote && !sesi.boleh_ubah)
    return NextResponse.json({ error: "Pilihan tidak bisa diubah" }, { status: 400 });

  const kode = randomBytes(4).toString("hex").toUpperCase();

  if (sudahVote) {
    await db.query(
      `UPDATE suara SET branding_id=$1, kode_terima=$2, diubah_pada=now() WHERE pemilih_id=$3`,
      [branding_id, kode, session.sub]
    );
  } else {
    await db.query(
      `INSERT INTO suara (pemilih_id, branding_id, kode_terima) VALUES ($1,$2,$3)`,
      [session.sub, branding_id, kode]
    );
  }
  return NextResponse.json({ ok: true, kode_terima: kode });
}