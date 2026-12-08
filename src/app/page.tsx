import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { APP_NAME } from "@/lib/config";
import {
  Vote,
  ShieldCheck,
  Clock,
  CheckCircle2,
  ArrowRight,
  Users,
  Award,
  HelpCircle,
  Lock,
  Sparkles,
  MessageCircle,
  Send,
  Mail,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface SesiInfo {
  mulai: string | null;
  selesai: string | null;
  boleh_ubah: boolean;
  tampil_hasil: string;
  terkunci: boolean;
}

function formatWaktu(iso: string | null): string {
  if (!iso) return "Belum dijadwalkan";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(iso)) + " WIB";
  } catch {
    return iso;
  }
}

export default async function HomePage() {
  const session = await getSession();

  const dashboardHref = session
    ? session.peran === "super_admin"
      ? "/sa"
      : session.peran === "admin"
      ? "/admin"
      : "/pemilih"
    : "/login";

  const dashboardLabel = session ? "Buka Dashboard" : "Masuk untuk Memilih";

  // Ambil data ringkasan sesi & statistik secara aman
  let sesi: SesiInfo | null = null;
  let totalKandidat = 0;
  let totalSuara = 0;

  try {
    const db = await getDb();
    const {
      rows: [sesiRow],
    } = await db.query<SesiInfo>(
      `SELECT mulai, selesai, boleh_ubah, tampil_hasil, terkunci FROM sesi WHERE id = 'singleton'`
    );
    sesi = sesiRow ?? null;

    const {
      rows: [kandidatRow],
    } = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM branding WHERE status = 'disetujui'`
    );
    totalKandidat = Number(kandidatRow?.count ?? 0);

    const {
      rows: [suaraRow],
    } = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM suara`
    );
    totalSuara = Number(suaraRow?.count ?? 0);
  } catch {
    // Fallback jika database belum diinisialisasi
  }

  const now = new Date();
  const mulaiDate = sesi?.mulai ? new Date(sesi.mulai) : null;
  const selesaiDate = sesi?.selesai ? new Date(sesi.selesai) : null;

  let statusText = "Menunggu Jadwal Panitia";
  let statusBadgeClass = "bg-amber-50 text-amber-700 border-amber-200";
  let dotClass = "bg-amber-500";

  if (sesi?.terkunci) {
    statusText = "Sesi Dikunci Panitia";
    statusBadgeClass = "bg-rose-50 text-rose-700 border-rose-200";
    dotClass = "bg-rose-500";
  } else if (mulaiDate && mulaiDate <= now && (!selesaiDate || selesaiDate > now)) {
    statusText = "Pemungutan Suara Sedang Berlangsung";
    statusBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
    dotClass = "bg-emerald-500 animate-pulse";
  } else if (selesaiDate && selesaiDate <= now) {
    statusText = "Pemungutan Suara Telah Selesai";
    statusBadgeClass = "bg-slate-100 text-slate-700 border-slate-200";
    dotClass = "bg-slate-500";
  }

  const appTagline =
    process.env.NEXT_PUBLIC_APP_TAGLINE ?? "Pemilihan Identitas & Branding Resmi OSPEK";
  const campusName =
    process.env.NEXT_PUBLIC_CAMPUS_NAME ?? "Panitia OSPEK Kampus";
  const helpEmail = process.env.NEXT_PUBLIC_HELP_EMAIL;
  const helpTelegram = process.env.NEXT_PUBLIC_HELP_TELEGRAM;
  const helpWhatsapp = process.env.NEXT_PUBLIC_HELP_WHATSAPP;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Navbar Sticky */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Vote className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight block leading-none">
                {APP_NAME}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {campusName}
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#jadwal" className="hover:text-blue-600 transition-colors">
              Jadwal &amp; Status
            </a>
            <a href="#alur" className="hover:text-blue-600 transition-colors">
              Alur Voting
            </a>
            <a href="#bantuan" className="hover:text-blue-600 transition-colors">
              Pusat Bantuan
            </a>
          </nav>

          <Link
            href={dashboardHref}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-all"
          >
            <span>{dashboardLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-b from-white via-blue-50/40 to-slate-50 pt-14 pb-16 sm:pt-20 sm:pb-24 border-b border-slate-200/60">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold mb-6 ${statusBadgeClass}`}
            >
              <span className={`w-2 h-2 rounded-full ${dotClass}`} />
              <span>{statusText}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight max-w-3xl mx-auto">
              Tentukan Wajah &amp; Identitas{" "}
              <span className="text-blue-600">{appTagline}</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Platform pemungutan suara elektronik resmi yang diselenggarakan oleh{" "}
              <strong className="font-semibold text-slate-800">{campusName}</strong>.
              Setiap suara terverifikasi secara unik, transparan, dan dilengkapi bukti
              tanda terima digital.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href={dashboardHref}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-md shadow-blue-600/20 transition-all"
              >
                <Vote className="w-5 h-5" />
                <span>{dashboardLabel}</span>
              </Link>
              <a
                href="#alur"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-base transition-all"
              >
                <span>Pelajari Tata Cara</span>
              </a>
            </div>

            {/* Ringkasan Statistik Live */}
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto text-left">
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Kandidat Lolos Kurasi
                  </p>
                  <p className="text-2xl font-bold text-slate-900">
                    {totalKandidat} <span className="text-sm font-normal text-slate-500">Branding</span>
                  </p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Partisipasi Masuk
                  </p>
                  <p className="text-2xl font-bold text-slate-900">
                    {totalSuara} <span className="text-sm font-normal text-slate-500">Suara</span>
                  </p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Sistem Validasi
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    1 Akun = 1 Suara Sah
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Jadwal & Ketentuan Sesi */}
        <section id="jadwal" className="py-14 max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span>Jadwal &amp; Ketentuan Pemilihan</span>
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Informasi waktu pelaksanaan dan aturan hak suara yang berlaku saat ini.
                </p>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-100 text-slate-700 self-start">
                {sesi?.tampil_hasil === "setelah_tutup"
                  ? "Hasil Ditampilkan Setelah Sesi Tutup"
                  : "Hasil Terpantau Real-Time"}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Waktu Dibuka
                </span>
                <p className="mt-1.5 text-sm font-bold text-slate-800">
                  {formatWaktu(sesi?.mulai ?? null)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Waktu Ditutup
                </span>
                <p className="mt-1.5 text-sm font-bold text-slate-800">
                  {formatWaktu(sesi?.selesai ?? null)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Perubahan Pilihan
                </span>
                <p className="mt-1.5 text-sm font-bold text-slate-800">
                  {sesi?.boleh_ubah
                    ? "Diperbolehkan selama sesi masih buka"
                    : "Final (tidak dapat diubah setelah kirim)"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Alur Voting 3 Langkah */}
        <section id="alur" className="py-10 pb-16 max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-slate-900">
              Alur Pemungutan Suara
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Ikuti tiga langkah singkat berikut untuk menyalurkan hak pilih Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center mb-4">
                1
              </div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-600" />
                <span>Masuk dengan Identitas</span>
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Gunakan NIM atau nomor identitas terdaftar beserta kata sandi yang
                dibagikan oleh panitia.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center mb-4">
                2
              </div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>Tinjau Konsep Branding</span>
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Pelajari logo, tagline, dan dokumen filosofi dari setiap kandidat
                branding yang telah lolos kurasi.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center mb-4">
                3
              </div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>Simpan Kode Tanda Terima</span>
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Kirim pilihan Anda dan catat kode tanda terima unik sebagai bukti
                sah partisipasi Anda.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer & Pusat Bantuan */}
      <footer id="bantuan" className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <HelpCircle className="w-4 h-4 text-blue-600" />
              <span>Kendala Login atau Lupa Kata Sandi?</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Hubungi desk bantuan {campusName} untuk reset sandi atau verifikasi akun.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            {helpWhatsapp && (
              <a
                href={`https://wa.me/${helpWhatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Panitia</span>
              </a>
            )}
            {helpTelegram && (
              <a
                href={`https://t.me/${helpTelegram.replace(/^@/, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{helpTelegram}</span>
              </a>
            )}
            {helpEmail && (
              <a
                href={`mailto:${helpEmail}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{helpEmail}</span>
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}