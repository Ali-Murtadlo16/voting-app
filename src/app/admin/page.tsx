"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminPage() {
  const router = useRouter();
  const [list, setList] = useState<any[]>([]);
  const [sesi, setSesi] = useState<any>(null);
  const [nama, setNama] = useState("");

  async function muat() {
    const r = await fetch("/api/admin/branding");
    if (r.status === 401) { router.push("/login"); return; }
    setList(await r.json());
    const rs = await fetch("/api/sa/aturan");
    setSesi(await rs.json());
  }

  useEffect(() => { muat(); }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Pengajuan Saya</h1>
          <div className="flex gap-2">
            <button onClick={() => router.push("/admin/ajukan")} className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700">+ Ajukan Branding</button>
            <button onClick={logout} className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-200">Keluar</button>
          </div>
        </div>

        {sesi && (
          <div className="rounded-xl bg-white p-4 shadow text-sm text-slate-600">
            Kuota pengajuan: <strong>{list.filter(b => b.status !== "ditolak").length}/{sesi.batas_pengajuan}</strong>
          </div>
        )}

        {list.length === 0 && (
          <div className="rounded-2xl bg-white p-8 shadow text-center text-slate-400">
            Belum ada pengajuan. Klik "+ Ajukan Branding" untuk memulai.
          </div>
        )}

        {list.map((b: any) => (
          <div key={b.id} className="rounded-2xl bg-white p-5 shadow space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-slate-900">{b.nama}</h3>
                {b.tagline && <p className="text-sm text-slate-500 italic">"{b.tagline}"</p>}
              </div>
              <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                b.status === "disetujui" ? "bg-green-100 text-green-700" :
                b.status === "ditolak" ? "bg-red-100 text-red-600" :
                "bg-yellow-100 text-yellow-700"}`}>
                {b.status}
              </span>
            </div>
            {b.logo_data && <img src={b.logo_data} alt="logo" className="h-16 w-16 rounded-lg object-contain border border-slate-200" />}
            {b.catatan_kurasi && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">Catatan: {b.catatan_kurasi}</p>
            )}
            {b.status === "disetujui" && (
              <p className="text-xs text-green-600">✓ Masuk bilik suara — tidak dapat diubah</p>
            )}
          </div>
        ))}

        <a href="/admin/hasil" className="block rounded-2xl bg-white p-4 shadow text-center font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700">
          Lihat Hasil Voting
        </a>
      </div>
    </main>
  );
}