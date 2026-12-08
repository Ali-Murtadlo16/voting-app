import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { randomBytes } from "crypto";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.peran !== "pemilih") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { branding_id?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const brandingId =
    typeof body.branding_id === "string" ? body.branding_id.trim() : "";
  if (!brandingId) {
    return NextResponse.json({ error: "Kandidat wajib dipilih" }, { status: 400 });
  }

  const db = await getDb();

  // 1. Pastikan akun pemilih masih aktif di database
  const {
    rows: [akun],
  } = await db.query<{ aktif: boolean; peran: string }>(
    `SELECT aktif, peran FROM akun WHERE id = $1`,
    [session.sub]
  );
  if (!akun || !akun.aktif || akun.peran !== "pemilih") {
    return NextResponse.json(
      { error: "Akun pemilih tidak aktif atau tidak ditemukan" },
      { status: 403 }
    );
  }

  // 2. Cek jadwal sesi dan status terkunci
  const {
    rows: [sesi],
  } = await db.query<{
    mulai: string | null;
    selesai: string | null;
    boleh_ubah: boolean;
    terkunci: boolean;
  }>(`SELECT mulai, selesai, boleh_ubah, terkunci FROM sesi WHERE id = 'singleton'`);

  if (!sesi || sesi.terkunci) {
    return NextResponse.json(
      { error: "Sesi voting sedang dikunci oleh panitia" },
      { status: 400 }
    );
  }

  const now = new Date();
  const aktif =
    sesi.mulai &&
    new Date(sesi.mulai) <= now &&
    (!sesi.selesai || new Date(sesi.selesai) > now);
  if (!aktif) {
    return NextResponse.json(
      { error: "Voting belum dimulai atau sudah berakhir" },
      { status: 400 }
    );
  }

  // 3. Pastikan kandidat valid dan sudah berstatus 'disetujui'
  const {
    rows: [kandidat],
  } = await db.query<{ id: string; status: string }>(
    `SELECT id, status FROM branding WHERE id = $1`,
    [brandingId]
  );
  if (!kandidat || kandidat.status !== "disetujui") {
    return NextResponse.json(
      { error: "Kandidat tidak valid atau belum disetujui panitia" },
      { status: 400 }
    );
  }

  // 4. Simpan suara secara atomik (anti race-condition / spam klik)
  const kode = randomBytes(4).toString("hex").toUpperCase();

  if (sesi.boleh_ubah) {
    const {
      rows: [hasil],
    } = await db.query<{ kode_terima: string }>(
      `INSERT INTO suara (pemilih_id, branding_id, kode_terima)
       VALUES ($1, $2, $3)
       ON CONFLICT (pemilih_id) DO UPDATE
       SET branding_id = EXCLUDED.branding_id,
           kode_terima = EXCLUDED.kode_terima,
           diubah_pada = now()
       RETURNING kode_terima`,
      [session.sub, brandingId, kode]
    );

    return NextResponse.json({ ok: true, kode_terima: hasil.kode_terima });
  } else {
    const {
      rows: [inserted],
    } = await db.query<{ kode_terima: string }>(
      `INSERT INTO suara (pemilih_id, branding_id, kode_terima)
       VALUES ($1, $2, $3)
       ON CONFLICT (pemilih_id) DO NOTHING
       RETURNING kode_terima`,
      [session.sub, brandingId, kode]
    );

    if (!inserted) {
      return NextResponse.json(
        { error: "Anda sudah memberikan suara dan pilihan tidak dapat diubah" },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, kode_terima: inserted.kode_terima });
  }
}