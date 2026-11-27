"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Verifikasi() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [salinan, setSalinan] = useState(false);

  useEffect(() => {
    fetch("/api/pemilih/hasil").then(r => {
      if (r.status === 401) { router.push("/login"); return; }
      return r.json();
    }).then(d => setData(d));
  }, []);

  async function salin(teks: string) {
    await navigator.clipboard.writeText(teks);
    setSalinan(true);
    setTimeout(() => setSalinan(false), 2000);
  }

  if (!data) return <p className="p-8 text-slate-500">Memuat…</p>;

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/pemilih")} className="text-sm text-blue-600 hover:underline">← Bilik Suara</button>
          <h1 className="text-xl font-bold text-slate-900">Verifikasi Hak Suara</h1>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow space-y-4">
          <div>
            <p className="text-xs text-slate-400 mb-1">Status</p>
            <p className="font-semibold text-slate-900">{data.sudah > 0 ? "✅ Suara tercatat" : "⏳ Belum memilih"}</p>
          </div>

          <div>
            <p className="text-xs text-slate-400 mb-1">Tingkat Partisipasi</p>
            <p className="font-semibold text-slate-900">{data.total > 0 ? Math.round((data.sudah / data.total) * 100) : 0}% ({data.sudah}/{data.total})</p>
          </div>

          {data.tampilkan && data.kandidat.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 mb-2">Pilihan Aktif Saat Ini (Peringkat):</p>
              {data.kandidat.slice(0, 3).map((k: any, i: number) => (
                <div key={i} className="flex justify-between text-sm py-1 border-b last:border-0">
                  <span className="text-slate-800">{i + 1}. {k.nama}</span>
                  <span className="text-slate-500">{k.suara} suara</span>
                </div>
              ))}
            </div>
          )}

          {data.sesi?.boleh_ubah && (
            <button onClick={() => router.push("/pemilih/ubah")} className="w-full rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100">
              Ubah Pilihan Suara
            </button>
          )}

          <button onClick={() => router.push("/pemilih/hasil")} className="w-full rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
            Lihat Quick Count
          </button>
        </div>
      </div>
    </main>
  );
}