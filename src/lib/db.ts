import { Client } from "pg";
import { seed } from "./seed";
import { mkdirSync } from "fs";

let client: Client | null = null;
let initialized = false;

export async function getDb(): Promise<Client> {
  if (client && initialized) return client;

  if (process.env.DATABASE_URL) {
    client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
  } else {
    mkdirSync("./.data/pglite", { recursive: true });
    const { PGlite } = await import("@electric-sql/pglite");
    const pglite = new PGlite("./.data/pglite");
    client = pglite as unknown as Client;
  }

  await migrate(client);
  await seed(client);
  initialized = true;
  return client;
}

async function migrate(db: Client) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS akun (
      id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      identitas     TEXT UNIQUE NOT NULL,
      nama          TEXT NOT NULL,
      peran         TEXT NOT NULL CHECK (peran IN ('super_admin','admin','pemilih')),
      password_hash TEXT NOT NULL,
      asal_kampus   TEXT,
      aktif         BOOLEAN NOT NULL DEFAULT true,
      dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS sesi (
      id              TEXT PRIMARY KEY DEFAULT 'singleton',
      mulai           TIMESTAMPTZ,
      selesai         TIMESTAMPTZ,
      jumlah_suara    INT NOT NULL DEFAULT 1,
      boleh_ubah      BOOLEAN NOT NULL DEFAULT true,
      tampil_hasil    TEXT NOT NULL DEFAULT 'realtime'
                        CHECK (tampil_hasil IN ('realtime','setelah_tutup')),
      batas_pengajuan INT NOT NULL DEFAULT 1,
      terkunci        BOOLEAN NOT NULL DEFAULT false
    )
  `);

  await db.query(`
    INSERT INTO sesi (id) VALUES ('singleton') ON CONFLICT DO NOTHING
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS branding (
      id             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      admin_id       TEXT NOT NULL REFERENCES akun(id),
      nama           TEXT NOT NULL,
      tagline        TEXT,
      asal_kampus    TEXT NOT NULL,
      logo_data      TEXT,
      pdf_path       TEXT,
      status         TEXT NOT NULL DEFAULT 'menunggu'
                       CHECK (status IN ('menunggu','disetujui','ditolak')),
      catatan_kurasi TEXT,
      dibuat_pada    TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS suara (
      id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      pemilih_id  TEXT NOT NULL REFERENCES akun(id),
      branding_id TEXT NOT NULL REFERENCES branding(id),
      kode_terima TEXT NOT NULL,
      dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
      diubah_pada TIMESTAMPTZ,
      UNIQUE (pemilih_id)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS online (
      akun_id       TEXT PRIMARY KEY REFERENCES akun(id),
      aktifitas     TEXT NOT NULL DEFAULT '',
      terakhir_ping TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}