"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function shuffleFisherYates<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function BilikSuara() {
  const router = useRouter();
  const [kandidat, setKandidat] = useState<any[]>([]);
  const [sesi, setSesi] = useState<any>(null);
  const [suaraSaya, setSuaraSaya] = useState<any>(null);
  const [pilihan, setPilihan] = useState<string | null>(null);
  const [previewLogo, setPreviewLogo] = useState<{ nama: string; url: string } | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  async function muat() {
    const r = await fetch("/api/pemilih/hasil");
    if (r.status === 401 || r.status === 403) {
      router.push("/login");
      return;
    }
    const d = await r.json();
    setSesi(d.sesi);
    setSuaraSaya(d.suaraSaya ?? null);
    if (d.suaraSaya?.branding_id) {
      setPilihan(d.suaraSaya.branding_id);
    }
    setKandidat(shuffleFisherYates(d.kandidat ?? []));
  }

  useEffect(() => {
    muat();
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  async function vote() {
    if (!pilihan) return;
    setLoading(true);
    setPesan("");
    try {
      const r = await fetch("/api/pemilih/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branding_id: pilihan }),
      });
      const d = await r.json();
      setLoading(false);
      if (d.ok) router.push("/pemilih/verifikasi");
      else {
        setPesan(d.error ?? "Gagal memilih");
        setKonfirmasi(false);
      }
    } catch {
      setLoading(false);
      setPesan("Koneksi terputus saat mengirim suara. Silakan coba lagi.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const mulai = sesi?.mulai ? new Date(sesi.mulai).getTime() : null;
  const selesai = sesi?.selesai ? new Date(sesi.selesai).getTime() : null;
  const aktif = Boolean(mulai) && mulai! <= nowMs && (!selesai || selesai > nowMs);
  const terkunciSuara = Boolean(suaraSaya) && !sesi?.boleh_ubah;

  const sisaDetik = selesai && aktif ? Math.max(0, Math.floor((selesai - nowMs) / 1000)) : 0;
  const jam = Math.floor(sisaDetik / 3600);
  const menit = Math.floor((sisaDetik % 3600) / 60);
  const detik = sisaDetik % 60;

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Bilik Suara</h1>
            <span
              className={`inline-block mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                suaraSaya
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {suaraSaya ? `✓ Sudah Memilih (${suaraSaya.kode_terima})` : "🗳 Hak Suara Aktif"}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => router.push("/pemilih/verifikasi")}
              className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Bukti Pilih
            </button>
            <button
              onClick={logout}
              className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-200"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* Banner Status & Countdown */}
        <div
          className={`rounded-xl p-3.5 text-sm font-medium flex items-center justify-between ${
            aktif ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          <span>
            {!mulai
              ? "⏳ Voting belum dimulai"
              : aktif
              ? "✅ Voting sedang berlangsung"
              : "🔒 Voting telah ditutup"}
          </span>
          {aktif && selesai && (
            <span className="font-mono text-xs font-bold bg-white/80 px-2 py-1 rounded">
              Sisa {jam > 0 ? `${jam}j ` : ""}{menit}m {detik}d
            </span>
          )}
        </div>

        {suaraSaya && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 text-xs text-blue-900 space-y-1">
            <p>
              Pilihan tercatat: <strong>{suaraSaya.nama_branding}</strong> (Kode:{" "}
              <code className="font-mono font-bold">{suaraSaya.kode_terima}</code>)
            </p>
            <p className="text-blue-700">
              {sesi?.boleh_ubah
                ? "Anda masih dapat mengubah pilihan di bawah selama sesi berlangsung."
                : "Pilihan Anda sudah bersifat final."}
            </p>
          </div>
        )}

        {pesan && (
          <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">
            {pesan}
          </p>
        )}

        {/* Daftar Kandidat */}
        {kandidat.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8 bg-white rounded-2xl shadow">
            Belum ada kandidat yang disetujui.
          </p>
        ) : (
          <div className="space-y-3">
            {kandidat.map((k: any) => {
              const bisaKlik = aktif && !terkunciSuara;
              const terpilih = pilihan === k.id;
              return (
                <div
                  key={k.id}
                  onClick={() => bisaKlik && setPilihan(k.id)}
                  className={`rounded-2xl bg-white p-4 shadow transition-all ${
                    terpilih ? "ring-2 ring-blue-600 bg-blue-50/20" : "hover:shadow-md"
                  } ${!bisaKlik ? "opacity-75 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <div className="flex items-center gap-3.5">
                    {k.logo_data && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewLogo({ nama: k.nama, url: k.logo_data });
                        }}
                        title="Klik untuk memperbesar logo"
                        className="shrink-0 group relative"
                      >
                        <img
                          src={k.logo_data}
                          alt={k.nama}
                          className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1 group-hover:scale-105 transition-transform"
                        />
                      </button>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900">{k.nama}</p>
                      <p className="text-xs font-medium text-slate-500">{k.asal_kampus}</p>
                      {k.tagline && (
                        <p className="text-xs text-slate-500 italic mt-1">"{k.tagline}"</p>
                      )}
                    </div>
                    {terpilih && (
                      <span className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
                        ✓
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {pilihan && aktif && !terkunciSuara && !konfirmasi && (
          <button
            onClick={() => setKonfirmasi(true)}
            className="w-full rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white hover:bg-blue-700 shadow-md"
          >
            {suaraSaya ? "Simpan Perubahan Pilihan" : "Konfirmasi Pilihan"}
          </button>
        )}

        {konfirmasi && (
          <div className="rounded-2xl bg-white p-5 shadow-lg space-y-3 border-2 border-blue-300">
            <p className="font-bold text-slate-900">Yakin dengan pilihanmu?</p>
            <p className="text-sm text-slate-600">
              Kamu memilih:{" "}
              <strong>{kandidat.find((k) => k.id === pilihan)?.nama}</strong>
            </p>
            <div className="flex gap-3 pt-1">
              <button
                onClick={vote}
                disabled={loading}
                className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Menyimpan…" : "Ya, Kirim Suara"}
              </button>
              <button
                onClick={() => setKonfirmasi(false)}
                className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        <a
          href="/pemilih/hasil"
          className="block rounded-2xl bg-white p-4 shadow text-center text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
        >
          Lihat Quick Count →
        </a>
      </div>

      {/* Modal Perbesar Logo */}
      {previewLogo && (
        <div
          onClick={() => setPreviewLogo(null)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3 text-center"
          >
            <p className="font-bold text-slate-900">{previewLogo.nama}</p>
            <img
              src={previewLogo.url}
              alt={previewLogo.nama}
              className="w-full max-h-72 object-contain rounded-xl border border-slate-100"
            />
            <button
              onClick={() => setPreviewLogo(null)}
              className="w-full rounded-xl bg-slate-100 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              Tutup Preview
            </button>
          </div>
        </div>
      )}
    </main>
  );
}