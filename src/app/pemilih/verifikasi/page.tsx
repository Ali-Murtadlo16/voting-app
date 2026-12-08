"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Verifikasi() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [salinan, setSalinan] = useState(false);

  useEffect(() => {
    fetch("/api/pemilih/hasil")
      .then((r) => {
        if (r.status === 401 || r.status === 403) {
          router.push("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => d && setData(d));
  }, [router]);

  async function salin(teks: string) {
    await navigator.clipboard.writeText(teks);
    setSalinan(true);
    setTimeout(() => setSalinan(false), 2000);
  }

  if (!data) return <p className="p-8 text-slate-500">Memuat…</p>;

  const suaraSaya = data.suaraSaya;
  const now = new Date();
  const mulai = data.sesi?.mulai ? new Date(data.sesi.mulai) : null;
  const selesai = data.sesi?.selesai ? new Date(data.sesi.selesai) : null;
  const sesiAktif =
    Boolean(mulai) && mulai! <= now && (!selesai || selesai > now);

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/pemilih")}
            className="text-sm text-blue-600 hover:underline"
          >
            ← Bilik Suara
          </button>
          <h1 className="text-xl font-bold text-slate-900">Verifikasi Hak Suara</h1>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow space-y-4">
          <div>
            <p className="text-xs text-slate-400 mb-1">Status Hak Suara Anda</p>
            <p className="font-semibold text-slate-900">
              {suaraSaya ? "✅ Suara Sah Tercatat" : "⏳ Anda Belum Memilih"}
            </p>
          </div>

          {suaraSaya && (
            <>
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 space-y-2">
                <p className="text-xs font-medium text-blue-700">
                  Kode Tanda Terima Digital
                </p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xl font-mono font-bold tracking-widest text-blue-900">
                    {suaraSaya.kode_terima}
                  </code>
                  <button
                    onClick={() => salin(suaraSaya.kode_terima)}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {salinan ? "✓ Tersalin" : "Salin Kode"}
                  </button>
                </div>
                <p className="text-[11px] text-blue-600">
                  Simpan kode ini sebagai bukti partisipasi Anda pada rekap panitia.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 space-y-1">
                <p className="text-xs text-slate-400">Pilihan Anda Saat Ini</p>
                <p className="font-semibold text-slate-900">
                  {suaraSaya.nama_branding}
                </p>
                <p className="text-xs text-slate-500">{suaraSaya.asal_kampus}</p>
                <p className="text-[11px] text-slate-400 pt-1">
                  Tercatat pada:{" "}
                  {new Date(
                    suaraSaya.diubah_pada ?? suaraSaya.dibuat_pada
                  ).toLocaleString("id-ID")}
                </p>
              </div>
            </>
          )}

          <div>
            <p className="text-xs text-slate-400 mb-1">Tingkat Partisipasi Global</p>
            <p className="font-semibold text-slate-900">
              {data.total > 0 ? Math.round((data.sudah / data.total) * 100) : 0}% (
              {data.sudah}/{data.total} pemilih)
            </p>
          </div>

          {suaraSaya && data.sesi?.boleh_ubah && sesiAktif && (
            <button
              onClick={() => router.push("/pemilih/ubah")}
              className="w-full rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100"
            >
              Ubah Pilihan Suara
            </button>
          )}

          <button
            onClick={() => router.push("/pemilih/hasil")}
            className="w-full rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            Lihat Quick Count
          </button>
        </div>
      </div>
    </main>
  );
}