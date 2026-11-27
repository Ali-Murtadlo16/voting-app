"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function QuickCount() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);

  async function muat() {
    const r = await fetch("/api/pemilih/hasil");
    if (r.status === 401) { router.push("/login"); return; }
    setData(await r.json());
  }

  useEffect(() => { muat(); const t = setInterval(muat, 15000); return () => clearInterval(t); }, []);

  if (!data) return <p className="p-8 text-slate-500">Memuat quick count…</p>;

  const partisipasi = data.total > 0 ? Math.round((data.sudah / data.total) * 100) : 0;
  const selisih = data.kandidat.length >= 2
    ? Number(data.kandidat[0].suara) - Number(data.kandidat[1].suara)
    : null;

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/pemilih")} className="text-sm text-blue-600 hover:underline">← Bilik Suara</button>
          <h1 className="text-xl font-bold text-slate-900">Quick Count</h1>
          <span className="ml-auto text-xs text-slate-400">Refresh tiap 15 detik</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white p-4 shadow text-center">
            <p className="text-2xl font-bold text-slate-900">{data.sudah}</p>
            <p className="text-xs text-slate-500">Suara Masuk</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow text-center">
            <p className="text-2xl font-bold text-slate-900">{partisipasi}%</p>
            <p className="text-xs text-slate-500">Partisipasi ({data.sudah}/{data.total})</p>
          </div>
        </div>

        {selisih !== null && (
          <div className="rounded-xl bg-white p-3 shadow text-center text-sm text-slate-600">
            Margin selisih terdepan: <strong>{selisih} suara</strong>
            {selisih === 0 && <span className="ml-2 text-yellow-600">🤝 Seri!</span>}
          </div>
        )}

        {!data.tampilkan ? (
          <div className="rounded-2xl bg-white p-8 shadow text-center">
            <p className="text-slate-400">Hasil akan ditampilkan setelah voting ditutup.</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-5 shadow space-y-3">
            <h2 className="font-semibold text-slate-700">Peringkat Kandidat</h2>
            {data.kandidat.map((k: any, i: number) => {
              const pct = data.sudah > 0 ? Math.round((Number(k.suara) / data.sudah) * 100) : 0;
              return (
                <div key={i} className="rounded-lg bg-slate-50 p-3">
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-slate-800">
                      {i === 0 ? "🏆" : i === 1 ? "🥈" : "🥉"} {k.nama}
                    </span>
                    <span className="text-sm font-bold text-blue-600">{k.suara} ({pct}%)</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-1">{k.asal_kampus}</p>
                  <div className="h-2 rounded-full bg-slate-200">
                    <div className="h-2 rounded-full bg-blue-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}