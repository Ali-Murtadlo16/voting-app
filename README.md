# BrandVote OSPEK — Aplikasi Live Voting Branding OSPEK Kampus

Implementasi aplikasi web **BrandVote OSPEK** (sistem desain **Akademika Suara**) sesuai PRD 1.0: tertutup (tanpa pendaftaran mandiri), ringan di HP (mulai lebar 360 px), dan *live* dengan mekanisme *polling* hemat.

## Fitur Utama per Peran

- **Semua Peran (`U-1`..`U-6`)**: Login dengan ID/NIM & kata sandi (`{identitas}@vote.local` di belakang layar), pengalihan otomatis sesuai peran, banner status sesi + hitung mundur dari jam server (WIB), bantuan & reset sandi, serta *ping* 30 detik (mencatat online & *force logout* otomatis bila akun dinonaktifkan).
- **Admin Biasa (`AB-1`..`AB-4`)**:
  - `/admin` — **Pengajuan Saya**: kuota akun, rekap status, filter, jam server, kartu pengajuan (Menunggu / Disetujui terkunci / Ditolak dengan catatan wajib), pratinjau lembar suara, dan log kurasi.
  - `/admin/ajukan` — **Form Ajukan Branding Baru**: nama (3–60 karakter), tagline (opsional), asal kampus otomatis, unggah logo (PNG/JPG/WEBP ≤ 1 MB, min. 600×600 px, kompres otomatis < 300 KB), unggah PDF (≤ 5 MB, dimuat hanya saat pratinjau dibuka), pernyataan karya orisinal, dan pratinjau kartu bilik suara langsung.
  - `/admin/hasil` — **Hasil**: memantau hasil sesuai aturan tampilan hasil.
- **Pengguna / Pemilih (`PG-1`..`PG-8`)**:
  - `/pemilih` — **Bilik Suara**: sapaan & lencana hak suara, banner hitung mundur jam server, panduan pemilihan, kartu kandidat Disetujui dengan **urutan diacak per akun**, penampil PDF, dan dialog konfirmasi suara (mendukung 1–5 suara sesuai aturan sesi).
  - `/pemilih/verifikasi` — **Verifikasi Hak Suara**: identitas DPT, waktu transaksi, kode tanda terima suara dengan tombol salin, pilihan aktif saat ini, dan tautan ubah pilihan.
  - `/pemilih/ubah` — **Ubah Pilihan Suara**: perbandingan *Semula → Menjadi*, pernyataan sadar, dan penerbitan kode tanda terima baru.
  - `/pemilih/hasil` — **Hasil Quick Count**: penyegaran otomatis tiap 15 detik, kartu suara masuk & margin selisih, tingkat partisipasi, dan peringkat kandidat (tersembunyi bila aturan = *Setelah voting ditutup*).
- **Super Admin (`SA-1`..`SA-5`)**:
  - `/sa` — **Dashboard Live**: penyegaran otomatis tiap 5 detik, sisa waktu & durasi berjalan, kartu Total DPT / Sudah Memilih (indikator kuorum 80%) / Pengguna Online (ping ≤ 90 detik), perolehan suara per kandidat + deteksi seri, daftar pengguna online beserta aktivitasnya, tombol **Mulai Voting**, **Perpanjang Waktu (+5/+10/+30 menit)**, **Tutup Voting Sekarang**, dan **Unduh Rekap (CSV)**.
  - `/sa/pengajuan` — **Pengajuan (Kurasi Branding)**: pencarian & filter, pratinjau PDF, setujui masuk bilik suara, tolak dengan kategori kendala & catatan wajib, batalkan kelulusan, **+ Tambah Usulan Khusus Super Admin**, serta panel **Kesiapan Bilik Suara** (indikator minimal 3 kandidat).
  - `/sa/akun` — **Pengguna & Pemilih**: ringkasan akun, **Impor Akun CSV Massal** (`identitas,nama,peran` + opsional `asal_kampus`, maks. 2 MB / 5.000 baris) dengan kata sandi acak 8 karakter yang ditampilkan satu kali & dapat diekspor ke CSV, **Tambah 1 Akun**, **Templat CSV**, tabel akun dengan pencarian & halaman, **Reset Sandi**, dan **Nonaktifkan / Aktifkan** (akun Super Admin aktif terkunci).
  - `/sa/aturan` — **Aturan Voting & Jadwal**: jadwal mulai/selesai WIB (+5m/+10m/+30m/+1 Jam), jumlah suara (1–5), izin ubah pilihan, tampilan hasil, batas pengajuan per admin (1–3), penguncian otomatis saat voting dimulai, ringkasan sesi, dan pakta netralitas.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Tanpa `DATABASE_URL`, aplikasi otomatis memakai database PostgreSQL *embedded* (**PGlite**) yang disimpan di `./.data/pglite`.

### Akun Awal (Mode Demo Lokal pada `.env.local`)

| Peran | ID Pengguna / NIM | Kata Sandi |
| :--- | :--- | :--- |
| **Super Admin** | `superadmin` | `admin12345` |
| **Admin Biasa** | `admin_sains`, `admin_humaniora`, `admin_teknik` | `admin123` |
| **Pengguna (Pemilih)** | `2406351000` s.d. `2406351039` | `pemilih123` |

## Deploy ke Production (Vercel + Supabase / Neon Postgres)

1. Buat database PostgreSQL gratis (mis. di Supabase atau Neon) dan salin *connection string*-nya.
2. Pada pengaturan *Environment Variables* di Vercel, isi variabel sesuai [`.env.example`](.env.example):
   - `DATABASE_URL` — *connection string* PostgreSQL.
   - `AUTH_SECRET` — kunci acak minimal 32 karakter.
   - `SEED_SUPERADMIN_ID` & `SEED_SUPERADMIN_PASSWORD` — kredensial akun Super Admin pertama.
   - `SEED_DEMO=false`.
3. Saat aplikasi pertama kali diakses, tabel database dan akun Super Admin awal dibuat otomatis.
