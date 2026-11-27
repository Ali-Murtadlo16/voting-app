"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SaDashboard() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function muat() {
    const r = await fetch("/api/sa/sesi");
    if (r.status === 401) { router.push("/login"); return; }
    setData(await r.json());
  }

  useEffect(() => { muat(); const t = setInterval(muat, 5000); return () => clearInterval(t); }, []);

  async function aksiSesi(aksi: string, menit?: number) {
    setLoading(true);
    await fetch("/api/sa/sesi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi, menit }) });
    await muat();
    setLoading(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (!data) return <p className="p-8 text-slate-500">Memuat dashboard…</p>;

  const { sesi, total, sudah, online, kandidat } = data;
  const now = new Date();
  const mulai = sesi.mulai ? new Date(sesi.mulai) : null;
  const selesai = sesi.selesai ? new Date(sesi.selesai) : null;
  const sedangBerlangsung = mulai && mulai <= now && (!selesai || selesai > now);
  const sudahSelesai = selesai && selesai < now;
  const statusLabel = !mulai ? "Belum Dimulai" : sedangBerlangsung ? "Sedang Berlangsung" : "Sudah Selesai";
  const kuorum = total > 0 ? Math.round((sudah / total) * 100) : 0;

  const sisaDetik = selesai ? Math.max(0, Math.floor((selesai.getTime() - now.getTime()) / 1000)) : 0;
  const sisaMenit = Math.floor(sisaDetik / 60);
  const sisaDetikSisa = sisaDetik % 60;

  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="mx-auto max-w-4xl space-y-4">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Dashboard Super Admin</h1>
          <button onClick={logout} className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-200">Keluar</button>
        </div>

        {/* Status & Kontrol Sesi */}
        <div className="rounded-2xl bg-white p-5 shadow space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${sedangBerlangsung ? "bg-green-100 text-green-700" : sudahSelesai ? "bg-slate-100 text-slate-500" : "bg-yellow-100 text-yellow-700"}`}>
                {statusLabel}
              </span>
              {sedangBerlangsung && selesai && (
                <p className="mt-1 text-sm text-slate-500">
                  Sisa: <strong>{sisaMenit}m {sisaDetikSisa}d</strong>
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {!sedangBerlangsung && !sudahSelesai && (
                <button onClick={() => aksiSesi("mulai")} disabled={loading}
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50">
                  Mulai Voting
                </button>
              )}
              {sedangBerlangsung && (
                <>
                  {[5, 10, 30].map(m => (
                    <button key={m} onClick={() => aksiSesi("perpanjang", m)} disabled={loading}
                      className="rounded-lg bg-blue-100 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-200 disabled:opacity-50">
                      +{m}m
                    </button>
                  ))}
                  <button onClick={() => aksiSesi("tutup")} disabled={loading}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                    Tutup Voting
                  </button>
                </>
              )}
              <a href="/api/sa/rekap" className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
                Unduh Rekap CSV
              </a>
            </div>
          </div>
        </div>

        {/* Statistik */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total DPT", value: total },
            { label: "Sudah Memilih", value: `${sudah} ${kuorum >= 80 ? "✓" : ""}`, sub: `${kuorum}% (kuorum 80%)` },
            { label: "Online Sekarang", value: online.length },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl bg-white p-4 shadow text-center">
              <p className="text-2xl font-bold text-slate-900">{k.value}</p>
              <p className="text-xs text-slate-500">{k.label}</p>
              {k.sub && <p className="text-xs text-slate-400">{k.sub}</p>}
            </div>
          ))}
        </div>

        {/* Perolehan Suara */}
        <div className="rounded-2xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-slate-700">Perolehan Suara</h2>
          {kandidat.length === 0 ? <p className="text-sm text-slate-400">Belum ada kandidat disetujui.</p> : (
            <div className="space-y-2">
              {kandidat.map((k: any, i: number) => {
                const pct = sudah > 0 ? Math.round((Number(k.suara) / sudah) * 100) : 0;
                const seri = i > 0 && k.suara === kandidat[0].suara;
                return (
                  <div key={i} className="rounded-lg bg-slate-50 p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium text-slate-800">{i + 1}. {k.nama} {seri && i > 0 ? "🤝" : i === 0 ? "🏆" : ""}</span>
                      <span className="text-sm font-bold text-blue-600">{k.suara} suara ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pengguna Online */}
        <div className="rounded-2xl bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-slate-700">Pengguna Online ({online.length})</h2>
          {online.length === 0 ? <p className="text-sm text-slate-400">Tidak ada pengguna online.</p> : (
            <div className="space-y-1">
              {online.map((o: any) => (
                <div key={o.akun_id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="text-slate-800">{o.nama}</span>
                  <span className="text-slate-500 capitalize">{o.aktifitas}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Navigasi */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Kelola Akun", href: "/sa/akun" },
            { label: "Kurasi Pengajuan", href: "/sa/pengajuan" },
            { label: "Aturan Voting", href: "/sa/aturan" },
          ].map((m) => (
            <a key={m.href} href={m.href} className="rounded-2xl bg-white p-4 shadow text-center font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700">
              {m.label}
            </a>
          ))}
        </div>

      </div>
    </main>
  );
}