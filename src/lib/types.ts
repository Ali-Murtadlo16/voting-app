export type Peran = "super_admin" | "admin" | "pemilih";
export type StatusPengajuan = "menunggu" | "disetujui" | "ditolak";
export type TampilHasil = "realtime" | "setelah_tutup";

export interface Akun {
  id: string;
  identitas: string;
  nama: string;
  peran: Peran;
  asal_kampus: string | null;
  aktif: boolean;
  dibuat_pada: Date;
}

export interface Sesi {
  id: string;
  mulai: Date | null;
  selesai: Date | null;
  jumlah_suara: number;
  boleh_ubah: boolean;
  tampil_hasil: TampilHasil;
  batas_pengajuan: number;
  terkunci: boolean;
}

export interface Branding {
  id: string;
  admin_id: string;
  nama: string;
  tagline: string | null;
  asal_kampus: string;
  logo_data: string | null;
  pdf_path: string | null;
  status: StatusPengajuan;
  catatan_kurasi: string | null;
  dibuat_pada: Date;
}

export interface Suara {
  id: string;
  pemilih_id: string;
  branding_id: string;
  kode_terima: string;
  dibuat_pada: Date;
  diubah_pada: Date | null;
}

export interface AkunOnline {
  akun_id: string;
  nama: string;
  peran: Peran;
  aktifitas: string;
  terakhir_ping: Date;
}

export interface JwtPayload {
  sub: string;
  identitas: string;
  nama: string;
  peran: Peran;
  iat: number;
  exp: number;
}
