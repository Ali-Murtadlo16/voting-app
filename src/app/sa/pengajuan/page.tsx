"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SaPengajuan() {
  const router = useRouter();
  const [list, setList] = useState<any[]>([]);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState("semua");
  const [catatan, setCatatan] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState("");

  async function muat() {
    const r = await fetch("/api/sa/pengajuan");
    if (r.status === 401) { router.push("/login"); return; }
    setList(await r.json());
  }

  useEffect(() => { muat(); }, []);

  async function aksi(aksiNama: string, id: string) {
    const r = await fetch("/api/sa/pengajuan", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aksi: aksiNama, id, catatan: catatan[id] })
    });
    const d = await r.json();
    if (d.error) { setPesan(d.error); return; }
    muat();
  }

  const disetujui = list.filter(b => b.status === "disetujui").length;
  const tampil = list.filter(b =>
    (filter === "semua" || b.status === filter) &&
    (b.nama.toLowerCase().includes(cari.toLowerCase()) || b.asal_kampus?.toLowerCase().includes(cari.toLowerCase()))
  );

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/sa")} className="text-sm text-blue-600 hover:underline">← Dashboard</button>
          <h1 className="text-xl font-bold text-slate-900">Kurasi Pengajuan</h1>
        </div>

        <div className={`rounded-2xl p-4 shadow text-sm font-medium ${disetujui >= 3 ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-700"}`}>
          Kesiapan Bilik Suara: {disetujui} kandidat disetujui {disetujui >= 3 ? "✓ Siap" : `— minimal 3, kurang ${3 - disetujui}`}
        </div>

        {pesan && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 flex justify-between"><span>{pesan}</span><button onClick={() => setPesan("")}>✕</button></div>}

        <div className="flex gap-3 flex-wrap">
          <input placeholder="Cari nama / kampus…" value={cari} onChange={e => setCari(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm flex-1 min-w-0" />
          <select value={filter} onChange={e => setFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="semua">Semua</option>
            <option value="menunggu">Menunggu</option>
            <option value="disetujui">Disetujui</option>
            <option value="ditolak">Ditolak</option>
          </select>
        </div>

        <div className="space-y-3">
          {tampil.length === 0 && <p className="text-sm text-slate-400 text-center py-8">Tidak ada pengajuan.</p>}
          {tampil.map((b: any) => (
            <div key={b.id} className="rounded-2xl bg-white p-5 shadow space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-slate-900">{b.nama}</h3>
                  <p className="text-xs text-slate-500">{b.asal_kampus} · oleh {b.nama_admin}</p>
                  {b.tagline && <p className="text-sm text-slate-600 italic">"{b.tagline}"</p>}
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${b.status === "disetujui" ? "bg-green-100 text-green-700" : b.status === "ditolak" ? "bg-red-100 text-red-600" : "bg-yellow-100 text-yellow-700"}`}>
                  {b.status}
                </span>
              </div>

              {b.logo_data && <img src={b.logo_data} alt="logo" className="h-20 w-20 rounded-lg object-contain border border-slate-200" />}
              {b.catatan_kurasi && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">Catatan: {b.catatan_kurasi}</p>}

              {b.status === "menunggu" && (
                <div className="space-y-2">
                  <button onClick={() => aksi("setujui", b.id)} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700">Setujui</button>
                  <input placeholder="Catatan penolakan (wajib)…" value={catatan[b.id] ?? ""} onChange={e => setCatatan({ ...catatan, [b.id]: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <button onClick={() => aksi("tolak", b.id)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">Tolak</button>
                </div>
              )}
              {b.status === "disetujui" && (
                <button onClick={() => aksi("batal", b.id)} className="rounded-lg bg-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-300">Batalkan Kelulusan</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}