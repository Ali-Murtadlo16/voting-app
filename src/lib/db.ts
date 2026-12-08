import { Pool, type PoolClient } from "pg";
import { seed } from "./seed";
import { mkdirSync } from "fs";

type DbClient = Pick<Pool, "query">;

const globalForDb = globalThis as unknown as {
  dbInstance?: DbClient;
  dbInitPromise?: Promise<DbClient>;
};

export async function getDb(): Promise<DbClient> {
  if (globalForDb.dbInstance) return globalForDb.dbInstance;
  if (globalForDb.dbInitPromise) return globalForDb.dbInitPromise;

  globalForDb.dbInitPromise = (async () => {
    let db: DbClient;

    if (process.env.DATABASE_URL) {
      const isLocal =
        process.env.DATABASE_URL.includes("localhost") ||
        process.env.DATABASE_URL.includes("127.0.0.1");

      const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: isLocal ? false : { rejectUnauthorized: false },
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      });

      pool.on("error", (err) => {
        console.error("Unexpected PostgreSQL pool error:", err);
      });

      db = pool;
    } else {
      mkdirSync("./.data/pglite", { recursive: true });
      const { PGlite } = await import("@electric-sql/pglite");
      const pglite = new PGlite("./.data/pglite");
      db = pglite as unknown as DbClient;
    }

    await migrate(db);
    await seed(db as unknown as PoolClient);
    globalForDb.dbInstance = db;
    return db;
  })();

  try {
    return await globalForDb.dbInitPromise;
  } catch (err) {
    globalForDb.dbInitPromise = undefined;
    throw err;
  }
}

async function migrate(db: DbClient) {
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