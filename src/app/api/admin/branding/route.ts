import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { LOGO_MAX_BYTES } from "@/lib/config";

export async function GET() {
  const session = await getSession_();
  if (!session) return NextResponse.json([], { status: 401 });
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT * FROM branding WHERE admin_id = $1 ORDER BY dibuat_pada DESC`,
    [session.sub]
  );
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession_();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const nama = typeof body.nama === "string" ? body.nama.trim() : "";
  const tagline = typeof body.tagline === "string" ? body.tagline.trim() : "";
  const logoData = typeof body.logo_data === "string" ? body.logo_data : null;

  if (!nama || nama.length < 3 || nama.length > 60) {
    return NextResponse.json({ error: "Nama harus 3–60 karakter" }, { status: 400 });
  }
  if (tagline.length > 140) {
    return NextResponse.json({ error: "Tagline maksimal 140 karakter" }, { status: 400 });
  }
  if (logoData) {
    if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logoData)) {
      return NextResponse.json(
        { error: "Format gambar logo tidak valid (wajib PNG/JPG/WEBP)" },
        { status: 400 }
      );
    }
    const approxBytes = Math.ceil((logoData.length * 3) / 4);
    if (approxBytes > LOGO_MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar logo melebihi batas maksimal 1 MB" },
        { status: 400 }
      );
    }
  }

  const db = await getDb();
  const {
    rows: [akun],
  } = await db.query(`SELECT asal_kampus FROM akun WHERE id = $1`, [session.sub]);
  const {
    rows: [sesi],
  } = await db.query(`SELECT batas_pengajuan FROM sesi WHERE id = 'singleton'`);
  const {
    rows: [{ jumlah }],
  } = await db.query(
    `SELECT COUNT(*) AS jumlah FROM branding WHERE admin_id = $1 AND status != 'ditolak'`,
    [session.sub]
  );
  if (Number(jumlah) >= sesi.batas_pengajuan) {
    return NextResponse.json(
      { error: `Maksimal ${sesi.batas_pengajuan} pengajuan` },
      { status: 400 }
    );
  }
  await db.query(
    `INSERT INTO branding (admin_id, nama, tagline, asal_kampus, logo_data)
     VALUES ($1, $2, $3, $4, $5)`,
    [session.sub, nama, tagline || null, akun?.asal_kampus ?? "Umum", logoData]
  );
  return NextResponse.json({ ok: true });
}

async function getSession_() {
  const s = await getSession();
  return s?.peran === "admin" ? s : null;
}