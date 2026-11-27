import { Client } from "pg";
import { hashPassword } from "./password";

export async function seed(db: Client) {
  const demo = process.env.SEED_DEMO === "true";

  const saId   = process.env.SEED_SUPERADMIN_ID      ?? "superadmin";
  const saPass = process.env.SEED_SUPERADMIN_PASSWORD ?? "admin12345";
  const saNama = process.env.SEED_SUPERADMIN_NAME     ?? "Super Admin";

  await db.query(
    `INSERT INTO akun (identitas, nama, peran, password_hash, aktif)
     VALUES ($1, $2, 'super_admin', $3, true)
     ON CONFLICT (identitas) DO NOTHING`,
    [saId, saNama, hashPassword(saPass)]
  );

  if (!demo) return;

  const admins = [
    { identitas: "admin_sains",     nama: "Admin Sains",     kampus: "Fakultas Sains" },
    { identitas: "admin_humaniora", nama: "Admin Humaniora", kampus: "Fakultas Humaniora" },
    { identitas: "admin_teknik",    nama: "Admin Teknik",    kampus: "Fakultas Teknik" },
  ];

  for (const a of admins) {
    await db.query(
      `INSERT INTO akun (identitas, nama, peran, password_hash, asal_kampus, aktif)
       VALUES ($1, $2, 'admin', $3, $4, true)
       ON CONFLICT (identitas) DO NOTHING`,
      [a.identitas, a.nama, hashPassword("admin123"), a.kampus]
    );
  }

  for (let i = 0; i < 40; i++) {
    const nim = `240635${1000 + i}`;
    await db.query(
      `INSERT INTO akun (identitas, nama, peran, password_hash, aktif)
       VALUES ($1, $2, 'pemilih', $3, true)
       ON CONFLICT (identitas) DO NOTHING`,
      [nim, `Pemilih ${i + 1}`, hashPassword("pemilih123")]
    );
  }
}